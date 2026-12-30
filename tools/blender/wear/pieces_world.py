"""pieces_world.py : what is only sold, or found, in one place of the world. Each is described once and fits all ten characters:
@world(name, place, bone) puts 'koala-pumpkin', 'dolphin-pumpkin' ... into ALL. A thing that stands on the head is drawn round its own foot
(y = 0 where it touches) and set down by top(); a thing carried on the back by back()."""
from pieces import *
from pieces_body import *
import pieces_ear as _e
from pieces_body import wrist_
WORLD={}
# A head is round and a foot is flat: what stands on one is bent down over it, its lowest part most (SIT: how high up that reaches), or there is air under its
# rim. The head under a piece is a small table: 16 ways round, five steps out (LR). Bent here for the pictures and for what is written for each character; a
# file that serves all ten stays flat (FLAT) and brings the ten tables along, and characters3d-wear.js does the same with them.
SIT=dict(breadbasket=.13,trophy=.10,sandcastle=.10,ferry=.12,funnel=.14,cloud=.16,snowglobe=.11,bigstamp=.10,lifecrown=.80,daystar=.12); LR=.08; FLAT=[False]; LEVEL=('lifecrown','daystar'); LIFT=dict(ferry=.034,daystar=.030,sandcastle=.010)      # a ring stays a plain ring: it is only tilted
def lay(K):
    """how high the head is under the piece, in the piece's own measure, against its middle"""
    b=K.b if K.b.kind!='lite' else FULL.setdefault(K.b.n,None) or FULL.update({K.b.n:Body(K.b.n)}) or FULL[K.b.n]; i=np.linalg.inv(K.seat); up=nrm(K.seat[:3,1]); H_=np.zeros((5,16))
    for q in range(5):
        for w in range(16):
            o=ap(K.seat,np.array([[math.sin(w*np.pi/8)*q*LR,0,math.cos(w*np.pi/8)*q*LR]]))[0]; h=b.head.ray_cast(Vector(o+up*1.2),Vector(-up))[0]; H_[q,w]=ap(i,np.array([list(h)]))[0][1] if h else -9
    H_-=H_[0,0]; g=np.clip(H_+.018*np.minimum(1,np.arange(5)*LR/.2)[:,None],-.17,.06); g[1:]=(np.roll(g[1:],1,1)+2*g[1:]+np.roll(g[1:],-1,1))/4
    if K.name in LEVEL:
        w=np.arange(16)*np.pi/8; o=g; q0=g.mean(1,keepdims=True); g=np.array([q.mean()+2*(q*np.sin(w)).mean()*np.sin(w)+2*(q*np.cos(w)).mean()*np.cos(w) for q in g]); g=q0+(g-q0)*.8; g+=max(0,(o-g)[2 if K.name=='daystar' else 3].max())*(1 if K.name=='daystar' else .7)
    g+=LIFT.get(K.name,0); return g.round(3)
def settle(K,h):
    g=lay(K); i=np.linalg.inv(K.seat)
    for p in K.parts:
        q=ap(i,p['V']); r=np.minimum(np.hypot(q[:,0],q[:,2])/LR,3.999); a=(np.arctan2(q[:,0],q[:,2])/np.pi*8)%16; r0=r.astype(int); a0=a.astype(int)%16; a1=(a0+1)%16; u=r-r0; v=a-a.astype(int); d=(g[r0,a0]*(1-v)+g[r0,a1]*v)*(1-u)+(g[r0+1,a0]*(1-v)+g[r0+1,a1]*v)*u
        t=np.clip(q[:,1]/h,0,1); q[:,1]+=d*(1-t*t*(3-2*t)); p['V']=ap(K.seat,q)
PENDANT=('bottle','opal','fireflies','waxseal','magnifier','lifebook','mannajar','namestone','namestoneg','whitestone')
def world(name,place,bone=None):
    def f(fn0):
        def fn(K):
            K.name=name; HIGH[:]=dict(roo=[.115,.74],wally=[.065,.84],**(dict.fromkeys(('finn','maggie','kiki','sunny','lumi'),[.055,.82]) if name in('magnifier','mannajar','namestone','lifebook') else {})).get(K.b.n,[0.,1.]) if K.b.kind=='face' and name in PENDANT else [0.,1.]
            try: fn0(K)
            finally: HIGH[:]=[0.,1.]
            if name in SNUG: snug(K,K.tm)
            if name in SIT and not FLAT[0]: settle(K,SIT[name])
            if getattr(K,'cloth',None) and K.b.kind=='face': i,m,n=K.cloth; K.parts[i]['V']=over(K,m,K.parts[i]['V'],n)
        WORLD[name]=place
        for i in NAMES: ALL[f'{i}-{name}']=(fn,bone or dict(head='head',ear='head',neck='chest',body='skin')[place])
        return fn0
    return f
# where something stands on the head: how far forwards, how large, how far it leans back, and what of a crest stays up
TOP=dict(finn=(.10,1.22,6),wommy=(.05,1.20,-2),lumi=(-.02,1.34,-3),sunny=(.0,1.02,-2),koda=(.02,1.42,-3),paddy=(.02,1.38,-3),kiki=(.10,1.16,2),roo=(.12,.80,9),wally=(.12,.80,9),maggie=(.10,1.18,2))
CURLS=dict(sandcastle=(.135,1.16),ferry=(.125,1.10),openbook=(.075,1.),bigstamp=(.115,1.2),snowglobe=(.115,1.2),cloud=(.115,1.1))      # Sunny has a ring of small curls on top: a thing goes over them, or stands among them
# ears and Finn's fin stay out of what stands on the head: how much smaller it is there, and how far further forwards (found by keep_clear.py)
FITS=dict(finn=dict(breadbasket=(0.84,0.05), pumpkin=(0.94,0.05), sandcastle=(0.73,0), ferry=(0.73,0.02), cloud=(0.79,0.02), bigstamp=(1,-0.02), lifecrown=(0.72,0), daystar=(1,0.02)),
  wommy=dict(breadbasket=(0.84,0.05), pumpkin=(0.85,0), sandcastle=(0.73,0), ferry=(0.73,0), snowglobe=(1,-0.02), openbook=(0.7,0.04), cloud=(0.7,0), bigstamp=(0.88,0), lifecrown=(0.72,0)),
  lumi=dict(lifecrown=(0.88,0), sandcastle=(0.67,0), ferry=(0.7,0), snowglobe=(1,-0.05), cloud=(0.73,0), bigstamp=(1,-0.08)),
  sunny=dict(sandcastle=(0.97,0), lifecrown=(0.94,0)),
  koda=dict(sandcastle=(0.91,0), ferry=(0.94,0), openbook=(0.91,0), cloud=(0.88,0), lifecrown=(0.96,0)),
  paddy=dict(sandcastle=(0.86,0), ferry=(0.94,0), openbook=(0.94,0), cloud=(0.85,0), lifecrown=(0.94,0)),
  roo=dict(breadbasket=(1,0.08), pumpkin=(1,0.04), sandcastle=(0.79,0.02), ferry=(0.73,0.02), openbook=(0.85,0.1), cloud=(0.85,0.06), bigstamp=(1,0.02), lifecrown=(0.88,0.08), daystar=(1,0.02)),
  wally=dict(breadbasket=(0.98,0.08), pumpkin=(1,0.06), sandcastle=(0.73,0.02), ferry=(0.67,0.02), snowglobe=(0.92,0), openbook=(1,0.08), cloud=(0.79,0.04), bigstamp=(1,0.02), lifecrown=(0.85,0.06), daystar=(0.98,0.02)))
TALL=('pumpkin','sandcastle','trophy','funnel','ferry','snowglobe','cloud','bigstamp','lifecrown','daystar','umbrella','breadbasket')      # in a profile picture these stay whole (portraits.py)
ONCE=('breadbasket','pumpkin','sandcastle','trophy','funnel','ferry','snowglobe','openbook','cloud','bigstamp','lifecrown','daystar')
def top(K,sink=.03,k=1.,crest=.30,turn=0.):
    z,s,t=TOP[K.b.n]; fk,fz=FITS.get(K.b.n,{}).get(K.name,(1,0)); s*=fk; z+=fz; up,wide=CURLS.get(K.name,(0,1)) if K.b.n=='sunny' else (0,1); sink-=up; k*=wide
    if K.b.n in('sunny','kiki') and crest is not None: K.crest=.02 if K.b.n=='sunny' else crest      # Sunny's crest is far larger than any hat: it is tucked away whole
    if K.name in ONCE: K.cord=s*wide/TOP['koda'][1]/FITS['koda'].get(K.name,(1,0))[0]      # one file serves all ten, drawn on Koda: what is round and long is as thick beside the rest in every picture
    K.seat=T(0,crown(K,0,z)-sink*s-.02*(s>1),z)@R('x',t)@R('y',turn)@S(s*k); return K.seat
def back(K,y,out=0.,roll=0.,up=0.): return Ft(K,0,y,out,back=True)@R('x',-up)@R('z',roll)
MID=dict(finn=.62,wommy=.62,lumi=.66,sunny=.46,koda=.62,paddy=.72,kiki=.64,roo=.76,wally=.78,maggie=.80)      # the middle of the back
def sling(K,ink,w=.030,h=None,s=1,out=.010,lean=.95,th=.4):
    """a strap round the body, over one shoulder and under the other arm"""
    h=MID[K.b.n]+.10 if h is None else h; f=K.b.frame('body',[0,h,Z0[K.b.n]],0,s*lean); a=np.linspace(0,360,K.n(60,30,140),endpoint=False); r=f.r(a,0*a); r=ni.gaussian_filter1d(ni.maximum_filter1d(np.minimum(r,np.median(r)*1.5),3,mode='wrap'),1.2,mode='wrap')+out; P=f.p(a,r,0*a); return K.tube(P,w,ink,K.n(8,5),closed=True,up=nrm(P-f.p(a,0*a,0*a)),flat=th)
SIDE2=dict(wommy=(50,.03),koda=(47,.05),paddy=(50,.04),roo=(48,.05),wally=(46,.05))
# a stick behind the ear: its end keeps away from the eye, and its tip goes up in front of an ear, never through it (roll, further round, higher)
SNUG=('treefruit','bookworm')
STICK=lambda K,roll:(roll,12,.045) if K.b.n in('finn','lumi','sunny','kiki','maggie') else (dict(wommy=-6,roo=16,wally=16).get(K.b.n,-14),-8 if K.b.n in('roo','wally') else 0,.0)
def temple(K,out=0.,roll=0.,da=0.,dy=0.):
    a,y=SIDE2.get(K.b.n) or _e.SIDE[K.b.n]; K.tm=H(K).M(a+da,y+dy,out,roll=roll); return K.tm
def whole(K): return K.b if K.b.kind not in('lite','face') else FULL.setdefault(K.b.n,None) or FULL.update({K.b.n:Body(K.b.n)}) or FULL[K.b.n]
def tucked(K,y,out,deep=-.030,near=.045):
    """a band round the head goes under the roots of the ears, never through an ear: it slips below the skin just before one and comes out behind it"""
    b=whole(K); E=b.P[b.wear>.45]
    if not len(E): return out
    f=H(FakeK(b)); a=np.arange(0,360,3.); o0=out(a) if callable(out) else np.full(len(a),out); P=f.on(a,o0,y(a)); d=np.array([np.linalg.norm(E-p,axis=1).min() for p in P]); u=sm(near+.045,near,d); u=ni.gaussian_filter1d(ni.maximum_filter1d(u,3,mode='wrap'),1.2,mode='wrap')
    return lambda x:(lambda k,o:o*(1-k)+deep*k)(np.interp(np.asarray(x)%360,np.r_[a,360],np.r_[u,u[:1]]),out(x) if callable(out) else out)
class FakeK:
    def __init__(s,b): s.b=b
def snug(K,m,least=.004):
    """what sits at the temple is pushed inwards until its middle touches the head"""
    if K.b.kind=='face': return
    V=np.concatenate([q['V'] for q in K.parts]); c=V.mean(0); r=np.linalg.norm(V-c,axis=1); V=V[r<r.max()*.5]; inn=-nrm(m[:3,2])
    for _ in range(4):
        d=np.array([ (lambda h:0 if (np.array(p)-np.array(h[0]))@np.array(h[1])<0 else h[3])(K.b.head.find_nearest(Vector(p))) for p in V[::max(1,len(V)//600)]]); g=np.partition(d,int(len(d)*.05))[int(len(d)*.05)]-least
        if g<.001: break
        V=V+inn*g
        for q in K.parts: q['V']=q['V']+inn*g
def over(K,m,V,n):
    """in the profile pictures a head is as it was drawn, not as in 3D: what lies on it like a cloth is laid over it there, so no forehead shows through its rim"""
    H=K.b.head; c=ap(m,np.array([[0,-.26,0]]))[0]; V=V.copy()
    for i in range(len(V)):      # the first row is the rim: it touches the head
        d=V[i]-c; L=np.linalg.norm(d); h=H.ray_cast(Vector(c),Vector(d/L)); o=.030 if i>=n else .012
        if h[0] is not None and h[3]+o>L: V[i]=c+d/L*(h[3]+o)
    return V
def wavy(K,m,rows,ink,n=64,soft=70,lies=False):
    """a skin turned round y whose radius and height change with the angle: rows of functions a -> (r, y)"""
    n=K.n(n); a=np.linspace(0,2*np.pi,n,endpoint=False); V=[]
    for r in rows: q=r(a); V.append(np.stack([np.sin(a)*q[0],np.broadcast_to(q[1],a.shape),np.cos(a)*q[0]],-1))
    ik=ink if isinstance(ink,str) else np.concatenate([[ink(i,j/n) for j in range(n)] for i in range(len(rows)-1)]); 
    if lies: K.cloth=(len(K.parts),m,n)
    return K.add(ap(m,np.concatenate(V)),grid(len(rows),n,True),ik if isinstance(ik,str) else np.array(ik,object),soft)
def digits(K,m,h,r,ink):
    """a round 13"""
    K.tube(ap(m,np.array([[-.42,.32,0],[-.27,.5,0],[-.27,0,0],[-.27,-.5,0]])*h),r,ink,K.n(6,4)); a=np.linspace(150,-90,K.n(12,7))*D; b=np.linspace(90,-150,K.n(12,7))*D; K.tube(ap(m,np.r_[np.c_[.18+np.cos(a)*.22,.25+np.sin(a)*.25,0*a],np.c_[.18+np.cos(b)*.24,-.25+np.sin(b)*.25,0*b]]*h),r,ink,K.n(6,4))

# ------------------------------------------------------------------ 1 the village
@world('breadbasket','head')
def breadbasket(K):
    K.ink('wick','#d9a35a','straw',True); K.ink('wick2','#b97f3c','straw',True); K.ink('red','#e2574c','cloth'); K.ink('white','#fffaf0','cloth'); K.ink('bun','#eeb05c','wood'); K.ink('bun2','#d98a3a','wood'); K.ink('cut','#fbe3b4','wood'); m=top(K,.035)
    K.lathe([(.001,.0),(.185,.0),(.20,.012),(.235,.13),(.215,.13),(.18,.03),(.001,.03)],m,'wick2',40)
    for i in range(5): y=.018+i*.026; ringof(K,m@T(0,y,0)@R('x',90),.205+.0075*i+.004*(i%2),.0155,'wick' if i%2 else 'wick2',44,7)
    ringof(K,m@T(0,.146,0)@R('x',90),.243,.021,'wick',44,8)
    wavy(K,m,[lambda a:(.235+0*a,.165+0*a),lambda a:(.262+0*a,.163+0*a),lambda a:(.272+.012*np.cos(8*a),.135+.0*a),lambda a:(.268+.020*np.cos(8*a),.085-.030*np.cos(8*a)),lambda a:(.262+.018*np.cos(8*a),.085-.030*np.cos(8*a)),lambda a:(.246+0*a,.140+0*a)],lambda i,u:'red' if int(u*32)%2 else 'white',64)
    def loaf(q,L,w,h):
        K.ball(q@S(L/w,1.,h/w),w,'bun',16)
        for x in (-.45,0,.45): K.tube(ap(q,np.c_[np.linspace(-.35,.35,K.n(7,4))*w*.6+x*L,np.linspace(-.62,.62,K.n(7,4))*w,h*1.0*np.sqrt(np.clip(1-np.linspace(-.62,.62,K.n(7,4))**2-x*x*.8,0.05,1))]),.008,'cut',4)
    for x,z,a in ((.10,.10,20),(-.12,.07,-30),(.02,-.10,80),(-.09,-.12,10),(.14,-.06,60)): loaf(m@T(x,.165,z)@R('y',a)@R('x',-90),.085,.072,.062)
    q=m@T(-.02,.235,.0)@R('y',35)@R('z',28); t=np.linspace(-1,1,K.n(18,9)); K.tube(ap(q,np.c_[t*.25,0*t,0*t]),.047*np.sqrt(1-(t*.985)**6),'bun2',K.n(12,7)); [K.tube(np.concatenate([ap(q@R('x',-35+u*55),np.array([[x-.038*u,0,.0475]])) for u in np.linspace(-1,1,K.n(6,4))]),.0075,'cut',4) for x in (-.16,-.08,0,.08,.16)]
@world('bunting','neck')
def bunting(K):
    f=Nk(K); K.ink('cord','#fff3dc','cloth'); C=['#f4695c','#f7c531','#4aa8ec','#4fcfa0','#f291b8']; [K.ink('c%d'%i,c,'cloth',i==0) for i,c in enumerate(C)]; y=hang(-.055,.015); loop(K,f,y,.018,.0105,None,'cord',80)
    r=float(f.r(0,-.05)); n=int(round(2*np.pi*r/.098)); 
    for i in range(n): 
        a=360*i/n; w=.043; o=np.array([[-w,.004],[w,.004],[w*.55,-.055],[0,-.112],[-w*.55,-.055]]); L=lie(f,a,y(a),y(a)-.115,.020,0) if not 62<side(a)<118 else f.M(a,y(a),.024,up=30); K.slab(o,L,.011,'c%d'%(i%5),.004)
# ------------------------------------------------------------------ 2 harvest
@world('pumpkin','head')
def pumpkin(K):
    K.ink('pump','#f28a2e','wood',True); K.ink('pump2','#dd6f1c','wood',True); K.ink('stem','#6f8f3a','wood'); K.ink('leaf','#6fb245','leaf'); m=top(K,.065); n=9; R0=.275
    def row(t):      # t 0 below .. 1 at the stem
        ph=mix(-62,90,t)*D; return lambda a:(R0*np.cos(ph)**.85*(1-.085*(1-np.abs(np.cos(n*a/2))**.7)) if np.cos(ph)>1e-6 else 0*a+.001,.165+.165*np.sin(ph)-.055*np.exp(-((1-t)/.16)**2))
    wavy(K,m,[row(t) for t in np.linspace(0,.985,K.n(18,9))],lambda i,u:'pump2' if (u*n+.5)%1<.10 or (u*n+.5)%1>.90 else 'pump',144)
    P=spline(np.array([[0,.255,0],[.004,.315,.0],[.03,.365,.006],[.075,.385,.012]]),K.n(12,6)); K.tube(ap(m,P),np.linspace(.040,.021,len(P)),'stem',K.n(8,6)); 
    K.blade(m@T(.03,.275,.03)@R('y',35)@R('x',62),.20,.085,'leaf',-.05,.35,.25,.10,(10,8)); a=np.linspace(0,3.4*2*np.pi,K.n(48,22)); K.tube(ap(m@T(-.045,.285,.055)@R('z',62)@R('x',18),np.c_[np.cos(a)*.022,.004*a/1.1+.0*a+.0,np.sin(a)*.022]@np.diag([1,1.7,1])),.0055,'leaf',5)
@world('sheaf','body')
def sheaf(K):
    K.ink('straw','#eec25a','straw',True); K.ink('straw2','#d9a53c','straw',True); K.ink('ear','#f6cf6c','wood',True); K.ink('rope','#b5503c','cloth'); K.ink('strap','#b5503c','cloth'); k=dict(sunny=.72,finn=.85,wally=.84).get(K.b.n,1.); m=back(K,MID[K.b.n]+.10,.105*k,-50)@T(0,.26,0) if K.b.kind=='face' else back(K,MID[K.b.n]+(-.09 if K.b.n=='wally' else .02),.105*k,-20)      # in the profile picture its ears look over the shoulder, or nobody would see what it is
    m=m@S(k); rnd=np.random.default_rng(5); sling(K,'strap',.028,s=-1)
    with on(K,back(K,MID[K.b.n])):
        N=[13,34,70][K.q]
        for i in range(N):
            q=math.sqrt((i+.5)/N); a=i*2.39996; x,z=math.cos(a)*q,math.sin(a)*q; b=np.array([[x*.105,-.36+.02*rnd.random(),z*.070],[x*.060,-.10,z*.045],[x*.052,.0,z*.040],[x*.085,.15,z*.065],[x*.185,.31+rnd.uniform(-.03,.05),z*.115+.01]]); P=spline(b,K.n(9,5)); K.tube(ap(m,P),.0085 if K.q else .013,'straw' if i%3 else 'straw2',K.n(5,4))
            d=nrm(P[-1]-P[-2]); u=nrm(np.cross(d,[.2,.1,1])); w=np.cross(d,u); L=[3,6,8][K.q]
            for j in range(L):
                for s in (1,-1) if K.q else (1,): c=P[-1]+d*(.018*j*(6/L))+(u*np.cos(j*1.57)+w*np.sin(j*1.57))*.011*s; e=np.eye(4); e[:3,:3]=np.c_[u,d,w]; e[:3,3]=c; K.ball(m@e@S(.62,1.35,.62),.0165,'ear',6)
        for y in (-.012,.012): ringof(K,m@T(0,y,0)@R('x',90),.060,.0125,'rope',22,6,sq=.8)
        K.tube(ap(m,np.array([[.02,0,.055],[.055,-.05,.075],[.05,-.11,.07]])),.0105,'rope',5); K.tube(ap(m,np.array([[-.01,0,.056],[-.04,-.045,.075],[-.055,-.085,.07]])),.0105,'rope',5); K.ball(m@T(0,0,.060),.023,'rope',9)
# ------------------------------------------------------------------ 3 the circuit
@world('trophy','head')
def trophy(K):
    gold(K); K.ink('gold2','#c98f1c','gold'); K.ink('wood','#7a3f2a','wood'); K.ink('red','#e2413c','cloth',True); K.ink('white','#fff8ea','plastic'); m=top(K,.035,.98)
    K.lathe([(.001,0),(.165,0),(.172,.010),(.172,.045),(.165,.055),(.150,.057),(.145,.070),(.145,.085),(.135,.092),(.001,.092)],m,'wood',36); K.box(m@T(0,.028,.172),.12,.034,.010,'gold',.004)
    K.lathe([(.001,.090),(.085,.090),(.080,.102),(.040,.120),(.026,.140),(.030,.150),(.040,.156),(.030,.163),(.030,.170),(.075,.186),(.120,.215),(.152,.265),(.165,.330),(.168,.385),(.178,.392),(.178,.402),(.163,.402),(.152,.330),(.110,.235),(.001,.205)],m,['gold']*5+['gold2']*2+['gold']*7+['gold']*2+['gold2']*3,44)
    for s in (1,-1): K.tube(ap(m,spline(np.array([[s*.160,.360,0],[s*.215,.385,0],[s*.265,.345,0],[s*.245,.270,0],[s*.175,.232,0],[s*.115,.222,0]]),K.n(18,9))),.0150,'gold',K.n(9,6))
    star(m@T(0,.300,.160)@R('x',-9),K,.062,.027,.020,'white')
    q=m@T(.215,.255,.020)
    for s in (1,-1): K.blade(q@R('z',s*70),.075,.026,'red',.012,-.2,.35,.3,(7,5)); K.blade(q@R('z',180+s*20),.15,.021,'red',.02,.1,.2,.22,(7,5))
    K.ball(q@S(1,1,.8),.018,'red',9)
def capecut(K,lo=(.60,.52),wide=.0):
    """the cloth of a cape, open in front"""
    S0=skin(K); k=dict(sunny=-.17,maggie=.16,finn=-.05,kiki=.0,roo=.05,wally=.05,lumi=.02).get(K.b.n,0.); nl=NL[K.b.n]+.015
    lo_=lambda V,M:V[:,1]-k-np.where(M['arm']>.5,-9,mix(lo[0],lo[1],sm(120,175,side(AX(V)))))
    return relax(cuts(S0,under(K,0,.2,nl),lo_,armhole(.46) if K.b.n in('sunny','kiki','maggie') else armhole(.80) if K.b.n=='finn' else wrist_(K,.50),lambda V,M:np.where(V[:,2]>0,np.abs(V[:,0])-mix(.20,.055,sm(.60+k,.93+k,V[:,1])),1.)),4),nl
@world('flagcape','body')
def flagcape(K):
    K.ink('w','#fffdf6','cloth'); K.ink('k','#2b2e3b','cloth'); K.ink('hem','#e2413c','cloth',True); gold(K); M,nl=capecut(K); hs=np.arange(.30,1.35,.095); M=M if K.q else lighten(M,1300 if K.b.n=='lumi' else 600)      # before the squares are cut in, or they go crooked
    M=plain(split(M,*[at(h) for h in hs],*[(lambda V,M,q=q:np.sin((AX(V)-q)*D)) for q in np.arange(-180,0,18.)]),'w'); c=M['V'][M['F']].mean(1); i=np.digitize(c[:,1],hs); j=np.floor((AX(c)+180)/18.).astype(int); M['ink']=np.where((i+j)%2==0,'w','k').astype(object); M['kept']=True; p=wear(K,M,.026,None,'hem'); trim(K,p,.017,'hem',step=.03); cord(K,nl-.006,.021,'hem',.022); y=nl-.03; button(K,Ft(K,0,y,.050),.042,'gold',None,None)
# ------------------------------------------------------------------ 4 the beach
@world('sandcastle','head')
def sandcastle(K):
    K.ink('sand','#f0cf8e','stone',True); K.ink('sand2','#dcb36a','stone',True); K.ink('dark','#8a6238','stone'); K.ink('stick','#a8713e','wood'); K.ink('flag','#f4695c','cloth'); K.ink('shell','#ffc9b8','shell'); K.ink('star','#ff8f6b','shell'); K.ink('white','#fff6ea','shell'); m=top(K,.040); rn=np.random.default_rng(3)
    wavy(K,m,[lambda a:(.0*a+.27,.0*a-.02),lambda a:(.262+.014*np.sin(5*a+1),.022+.010*np.sin(3*a)),lambda a:(.225+.012*np.sin(4*a),.050+.008*np.sin(5*a)),lambda a:(.0*a+.001,.066+0*a)],'sand2',48,lies=True)
    def tower(x,z,r,h,n,d=0.):
        q=m@T(x,.040,z); K.lathe([(r*1.10,0),(r*1.06,h*.5),(r,h*.82),(r*1.16,h*.88),(r*1.16,h),(r*.80,h),(r*.80,h-.018),(.001,h-.018)],q,['sand']*3+['sand2']+['sand']*3,26)
        for i in range(n): K.box(q@R('y',360*i/n+d)@T(0,h+.012,r*.98),r*1.05*2*np.pi/n*.50,.036,r*.34,'sand',.006)
    tower(0,-.03,.105,.255,7); tower(.150,.075,.062,.150,5,20); tower(-.150,.070,.062,.165,5,8); tower(.115,-.165,.055,.150,5); tower(-.115,-.165,.055,.130,5)
    a=np.linspace(0,180,K.n(10,6))*D; o=np.r_[[[.036,0]],np.c_[np.cos(a)*.036,.055+np.sin(a)*.036],[[-.036,0]]]; K.slab(o,m@T(0,.045,.083),.020,'dark',.004); K.box(m@T(0,.205,.077),.022,.050,.012,'dark',.005); K.box(m@T(.150,.120,.137),.016,.034,.010,'dark',.004); K.box(m@T(-.150,.130,.132),.016,.034,.010,'dark',.004)
    K.tube(ap(m,np.array([[0,.24,-.03],[.004,.42,-.03]])),.0075,'stick',6); K.slab(np.array([[0,.05],[0,-.05],[.13,.004]]),m@T(.008,.372,-.03),.008,'flag',.003)
    star(m@T(.095,.055,.215)@R('x',-55)@R('z',12),K,.040,.019,.013,'star'); K.ball(m@T(-.085,.060,.220)@S(1,.7,1),.026,'shell',10); K.ball(m@T(-.02,.052,.245)@S(1.2,.7,1),.017,'white',9)
@world('bottle','neck')
def bottle(K):
    f=Nk(K); K.ink('cord','#b98a53','straw'); K.ink('glass','#8fd8c8','clear',True); K.ink('cork','#c98f56','wood'); K.ink('paper','#fff0cf','paper'); K.ink('red','#e2574c','cloth'); y=vhang(-.12,.01,64); loop(K,f,y,.018,.010,None,'cord',80); L=lie(f,0,-.13,-.27,.012,0); m=L@T(0,-.062,.072)@R('z',68)
    K.lathe([(.001,-.118),(.052,-.118),(.066,-.106),(.068,-.090),(.068,.020),(.058,.050),(.030,.074),(.027,.108),(.033,.112),(.033,.124),(.024,.126)],m,'glass',28); K.lathe([(.001,.098),(.021,.098),(.024,.150),(.020,.156),(.001,.157)],m,'cork',14)
    K.lathe([(.001,-.082),(.030,-.082),(.032,-.078),(.032,.028),(.030,.032),(.001,.032)],m@R('z',5)@T(.004,0,0),'paper',18); ringof(K,m@R('z',5)@T(.004,-.025,0)@R('x',90),.0335,.0065,'red',18,6)
    for q in (.062,): ringof(K,m@T(0,q,0)@R('x',90),.044,.009,'cord',18,6)
    K.tube(np.array([f.on(-9,.020,y(-9)),ap(m,np.array([[.02,.075,.03]]))[0]]),.0085,'cord',5); K.tube(np.array([f.on(9,.020,y(9)),ap(m,np.array([[.066,-.03,.0]]))[0]]),.0085,'cord',5); ringof(K,m@T(0,-.045,0)@R('x',90),.070,.0085,'cord',22,6)
# ------------------------------------------------------------------ 5 the outback
@world('swag','body')
def swag(K):
    K.ink('roll','#8f9a5e','cloth',True); K.ink('roll2','#6f7a43','cloth',True); K.ink('in','#f3dcae','cloth'); K.ink('belt','#8a5230','plastic'); gold(K); K.ink('mug','#4aa3df','shell'); K.ink('rim','#fffaf0','shell'); k=dict(sunny=.72,finn=.84).get(K.b.n,1.); m=(T(*(-.33,.21) if K.b.n=='maggie' else (-.32,.16) if K.b.n=='wally' else (-.28,.26) if K.b.n=='roo' else (-.46,.13),0)@back(K,MID[K.b.n]+.05,.100*k)@R('y',180)@R('z',-28) if K.b.kind=='face' else back(K,MID[K.b.n]+.05,.100*k))@S(k); [sling(K,'belt',.024,s=s,lean=.80) for s in (1,-1)]      # in the profile picture one end looks over the shoulder
    with on(K,back(K,MID[K.b.n])):
        q=m@R('z',90); L=.33; K.lathe([(.001,-L+.012),(.09,-L+.012),(.108,-L),(.118,-L+.02),(.120,-L*.5),(.114,0),(.120,L*.5),(.118,L-.02),(.108,L),(.09,L-.012),(.001,L-.012)],q,['in']*2+['roll2']+['roll']*4+['roll2']+['in']*2,30,60)
        for s in (1,-1): a=np.linspace(0,2.4*2*np.pi,K.n(34,16)); r=np.linspace(.012,.098,len(a)); K.tube(ap(m@T(s*(L-.006),0,0)@R('y',90),np.c_[np.cos(a)*r,np.sin(a)*r,0*a]),.0095,'roll2',5)
        a=np.linspace(-L+.02,L-.02,K.n(10,5)); K.tube(ap(m,np.c_[a,0*a+.075,0*a+.090]),.0085,'roll2',5)
        for x in (-.17,.17): ringof(K,m@T(x,0,0)@R('y',90),.121,.015,'belt',30,6); K.box(m@T(x,.02,.128),.050,.050,.014,'gold',.006); K.box(m@T(x,.02,.136),.022,.026,.010,'belt',.003)
        g=m@T(.255,-.135,.075)@R('z',14); K.lathe([(.001,-.045),(.040,-.045),(.045,-.038),(.045,.038),(.048,.044),(.041,.044),(.038,-.034),(.001,-.034)],g,['mug']*3+['rim']*4,20); K.tube(ap(g,spline(np.array([[.043,.024,0],[.074,.020,0],[.076,-.012,0],[.043,-.022,0]]),K.n(9,5))),.0075,'mug',5); K.tube(np.array([ap(g,np.array([[0,.042,0]]))[0],ap(m,np.array([[.235,-.09,.080]]))[0]]),.006,'belt',4)
@world('opal','neck')
def opal(K):
    f=Nk(K); K.ink('cord','#6b452c','cloth'); K.ink('rock','#a5623c','stone',True); K.ink('rock2','#7f452a','stone',True); C=['#38c6c0','#3f7fe0','#7fe08a','#ff8a5c','#f2d04a','#d469d8']; [K.ink('o%d'%i,c,'pearl') for i,c in enumerate(C)]; y=vhang(-.115,.01,64); loop(K,f,y,.018,.010,None,'cord',80); m=lie(f,0,-.12,-.30,.030,0)@T(0,-.098,0)
    K.field(lambda p:(np.linalg.norm(p/np.array([.098,.112,.036]),axis=1)*(1+.07*np.sin(p[:,0]*38+1)+.06*np.sin(p[:,1]*33+2))-1)*.036,(-.12,-.13,-.045),(.12,.13,.045),.0125,lambda c:np.where(c[:,2]<.004,'rock2','rock').astype(object),m=m)
    def spots(c): v=np.sin(c[:,0]*62+1.3*np.sin(c[:,1]*47))+np.cos(c[:,1]*55+1.7*np.sin(c[:,0]*41)); return np.array(['o%d'%i for i in np.clip(((v+2)/4*6).astype(int),0,5)],object)
    K.field(lambda p:(np.linalg.norm(p/np.array([.068,.080,.032]),axis=1)*(1+.05*np.sin(p[:,0]*45+2))-1)*.032,(-.085,-.095,-.04),(.085,.095,.04),.0085,spots,m=m@T(0,-.004,.024),ratio=(.8,1.,1.))
    ringof(K,m@T(0,.122,-.004)@R('y',70),.022,.0075,'cord',14,6)
# ------------------------------------------------------------------ 6 the camp
@world('marshmallow','ear')
def marshmallow(K):
    K.ink('stick','#8a5a34','wood'); K.ink('mal','#fff6e6','petal',True); K.ink('toast','#e7a95a','petal',True); K.ink('burnt','#7b4a26','petal'); K.ink('leaf','#6fb245','leaf'); m=temple(K,.004,*STICK(K,-34))@S(1.3); P=np.array([[0,-.13,0],[.006,.05,.004],[-.004,.34,.0]]); K.tube(ap(m,spline(P,K.n(8,4))),np.linspace(.012,.009,K.n(8,4)),'stick',K.n(7,5))
    def mal(y,k,q,burnt=False): K.lathe([(.001,-.050),(.040,-.052),(.056,-.040),(.061,-.012),(.060,.018),(.055,.040),(.040,.052),(.001,.050)],m@T(0,y,0)@R('z',q)@S(k),['burnt' if burnt else 'toast']+['toast']*2+['mal']*2+['toast','burnt' if burnt else 'toast'],24,70)
    mal(.150,1.,6); mal(.262,.95,-8,True); K.blade(m@T(0,-.02,.0)@R('z',-60),.085,.026,'leaf',.02,.4,.3,.15,(7,5)); K.tube(ap(m,np.array([[.050,.125,.02],[.060,.085,.02],[.058,.065,.02]])),np.array([.012,.010,.013]),'mal',6)
@world('fireflies','neck')
def fireflies(K):
    f=Nk(K); K.ink('cord','#c9a36a','straw'); K.ink('glass','#cfeef2','clear',True); K.ink('glow','#fff27a','light'); K.ink('halo','#ffe27a','clear'); K.ink('bug','#3a2f38','plastic'); K.ink('wing','#e9f7ff','clear'); K.ink('grass','#7cc04f','leaf'); y=vhang(-.11,.01,64); loop(K,f,y,.018,.010,None,'cord',80); m=lie(f,0,-.12,-.33,.012,0)@T(0,-.135,.082)
    K.lathe([(.001,-.098),(.060,-.098),(.076,-.086),(.080,-.060),(.080,.030),(.070,.052),(.060,.060),(.060,.076),(.067,.080),(.067,.090),(.058,.090)],m,'glass',30); ringof(K,m@T(0,.063,0)@R('x',90),.066,.0095,'cord',24,6); K.tube(ap(m,np.array([[-.062,.065,0],[-.045,.115,-.015],[0,.135,-.02],[.045,.115,-.015],[.062,.065,0]])),.0085,'cord',5)
    for i in range(7 if K.q else 4): a=i*2.4; K.blade(m@T(math.cos(a)*.03,-.094,math.sin(a)*.03)@R('y',i*70)@R('x',12),.055+.018*(i%3),.009,'grass',.012,.8,.1,.3,(5,4))
    for x,yy,z,r,k in ((-.028,.018,.022,20,1.),(.034,-.024,.010,-30,.9),(.004,.050,-.020,60,.85),(.052,.150,.030,-20,.95)):
        q=m@T(x,yy,z)@R('z',r)@S(k); K.ball(q@T(0,-.012,0)@S(1,1.2,1),.0150,'glow',9); K.ball(q@T(0,-.012,0),.030,'halo',10); K.ball(q@T(0,.012,0)@S(1,1.1,1),.0105,'bug',7); [K.blade(q@T(0,.008,.008)@R('z',s*62)@R('x',-20),.032,.011,'wing',.004,.0,.1,.2,(4,3)) for s in (1,-1)]
# ------------------------------------------------------------------ 7 the bridge
def gullbird(K,m):
    K.field(lambda p:melt(.03,ell(p,(0,.055,-.005),(.044,.042,.075)),ell(p,(0,.115,.045),(.036,.036,.038)),ell(p,(0,.062,-.082),(.020,.014,.040))),(-.06,.0,-.14),(.06,.17,.10),.0105,'bird',m=m); [K.blade(m@T(s*.038,.078,.035)@R('y',s*4)@R('x',-98)@R('y',s*70),.140,.034,'grey',.0,.35,.2,.22,(7,5)) for s in (1,-1)]; K.lathe([(.0135,0),(.010,.016),(.001,.034)],m@T(0,.110,.078)@R('x',95),'beak',9); [K.ball(m@T(s*.022,.124,.070),.0068,'eye',7) for s in (1,-1)]; [K.tube(ap(m,np.array([[s*.016,.02,.0],[s*.016,-.012,.0]])),.0048,'beak',4) for s in (1,-1)]
@world('ferry','head')
def ferry(K):
    K.ink('hull','#2fa68f','shell',True); K.ink('cream','#fff4d8','shell'); K.ink('deck','#e0b070','wood'); K.ink('win','#35506e','glass'); K.ink('fun','#f7c531','shell'); K.ink('dark','#2e3440','shell'); K.ink('sea','#59b9e8','glass'); K.ink('foam','#ffffff','petal'); K.ink('bird','#ffffff','petal'); K.ink('grey','#b9c4d0','petal'); K.ink('beak','#f5923a','petal'); K.ink('eye','#26222b','plastic'); K.ink('ring','#f4695c','shell'); m=top(K,.040,.98,turn=62)
    wl=lambda r,y,h:(lambda a:(r+(.010*np.sin(9*a) if r>.24 else 0*a),y+h*np.sin(7*a+r*22)+0*a)); wavy(K,m@S(1.1,1,.92),[wl(.255,-.030,0)]+[wl(.275,.014,.010)]+[wl(r,.036,.007*min(1,r/.12)) for r in (.245,.21,.17,.13,.09,.05)]+[wl(.001,.036,0)],'sea',72,lies=True)
    a=np.linspace(0,2*np.pi,K.n(72,36),endpoint=False); K.tube(ap(m@S(1.1,1,.92),np.c_[np.sin(a)*(.272+.010*np.sin(9*a)),.022+.010*np.sin(7*a+6.05),np.cos(a)*(.272+.010*np.sin(9*a))]),.0135,'foam',K.n(7,4),closed=True)
    n=K.n(40,20,80); a=np.linspace(0,2*np.pi,n,endpoint=False); ov=lambda L,w,y:np.c_[np.sign(np.cos(a))*np.abs(np.cos(a))**1.0*L,0*a+y,np.sign(np.sin(a))*np.abs(np.sin(a))**.72*w]; R_=[ov(.21,.075,.020),ov(.262,.100,.075),ov(.275,.106,.098),ov(.275,.106,.110),ov(.262,.096,.110),ov(.258,.092,.100),ov(.01,.01,.100)]; K.add(ap(m,np.concatenate(R_)),grid(7,n,True),np.repeat(np.array(['hull','hull','cream','cream','cream','deck'],object),n),40)
    K.box(m@T(0,.140,0)@R('x',90),.36,.130,.075,'cream',.030); K.box(m@T(0,.182,0)@R('x',90),.40,.155,.012,'deck',.040); K.box(m@T(0,.212,0)@R('x',90),.22,.105,.052,'cream',.026); K.box(m@T(0,.243,0)@R('x',90),.25,.125,.011,'hull',.034)
    for s in (1,-1):
        for i in range(6): K.box(m@T(-.135+.054*i,.142,s*.0655),.034,.034,.006,'win',.006)
        for i in range(3): K.box(m@T(-.066+.066*i,.213,s*.053),.044,.026,.006,'win',.006)
        ringof(K,m@T(s*.235,.085,.066 if s>0 else -.066),.020,.0085,'ring',14,6); K.box(m@T(s*.150,.208,0)@R('x',90),.055,.070,.045,'hull',.014); K.box(m@T(s*.1785,.212,0)@R('y',90),.052,.024,.006,'win',.004)
    K.lathe([(.034,.0),(.031,.055),(.034,.058),(.034,.082),(.026,.082),(.001,.076)],m@T(0,.246,0)@R('z',-5),['fun','fun','dark','dark','dark'],20)
    q=m@T(-.150,.243,0)@R('y',-62); gullbird(K,q@S(1.15))
@world('sailor','neck','skin')
def sailor(K):
    K.ink('navy','#2f56a6','cloth',True); K.ink('white','#fffaf2','cloth'); K.ink('red','#ee5a4f','cloth'); S0=skin(K); nl=NL[K.b.n]+.030; b=K.b; rs=float(Nk(K).r(90,-.02)); w=rs+dict(sunny=.045,kiki=.05,maggie=.05).get(b.n,.075); d=.26 if b.n!='sunny' else .19; z0=Z0[b.n]; g=(d*.86+.02-.055)/w
    def edge(V,M):      # how far inside the collar's outer edge: it lies round the whole neck, over the shoulders, with a square end behind
        x=np.abs(V[:,0]); bk=low(w-x,V[:,1]-(nl-d)); fr=low(w-x,((V[:,1]-(nl-d*.86-.02))-x*g)/math.hypot(1,g)); t=sm(z0-.03,z0+.09,V[:,2]); return bk*(1-t)+fr*t
    vee=lambda V,M:np.where(V[:,2]>z0+.02,np.abs(V[:,0])-np.clip((V[:,1]-(nl-d*.80))*.42,0,1),1.); up=lambda V,M:nl+np.maximum(.10*sm(rs*.30,rs*1.0,np.abs(V[:,0])),.125*sm(.05,.6,M['arm']))-V[:,1]; M=relax(cuts(S0,up,edge,vee,armhole(.46) if b.n in('sunny','kiki','maggie') else armhole(.80) if b.n=='finn' else wrist_(K,.30)),9); M=M if K.q else lighten(M,1300 if b.n=="lumi" else 700)      # before the stripes are cut in, or they break up
    M=plain(split(M,*[(lambda V,M,q=q:edge(V,M)-q) for q in (.016,.028,.040,.052)]),'navy'); M['kept']=True; c=edge(M['V'],M)[M['F']].mean(1); M['ink'][((c>.016)&(c<.028))|((c>.040)&(c<.052))]='white'; wear(K,M,.026,None,'navy')
    q=Ft(K,0,nl-d*.80-.012,.046)
    with on(K,q):
        for s in (1,-1): K.blade(q@R('z',s*78),.125,.044,'red',.018,-.25,.35,.30,(9,6)); K.blade(q@R('z',180-s*24)@R('x',4),.165,.034,'red',.016,-.1,.2,.22,(9,6))
        K.ball(q@T(0,0,.010)@S(1,1.1,.8),.028,'red',12)
# ------------------------------------------------------------------ 8 the city
@world('umbrella','head')
def umbrella(K):
    C=['#f4695c','#fff3dc','#4aa8ec','#fff3dc','#f7c531','#fff3dc','#4fcfa0','#fff3dc']; [K.ink('p%d'%i,c,'cloth',i==0) for i,c in enumerate(C)]; silver(K); K.ink('band','#33508f','cloth'); f=H(K); K.crest=.30 if K.b.n in('sunny','kiki') else None; y=lambda a:mix(.030,-.03,sm(30,150,side(a))); loop(K,f,y,tucked(K,y,.012),.010,.026,'band',64,8); m=top(K,.0); h=.155; R0=.40 if K.b.n in('roo','wally') else .43
    def row(t): ph=t*np.pi/2*.93; return lambda a:(R0*np.sin(ph)*(1-.055*t**2*np.abs(np.sin(4*a))**.8),h+.21*np.cos(ph)-.0*a+.022*t**3*np.abs(np.sin(4*a)))
    ts=np.linspace(.02,1,K.n(13,7)); rows=[row(t) for t in ts]+[(lambda a,g=row(t):(g(a)[0]*.985,g(a)[1]-.010)) for t in ts[::-1]]; wavy(K,m,rows,lambda i,u:'p%d'%(int(u*8)%8),96)
    K.tube(ap(m,np.array([[0,.0,0],[0,h+.21,0]])),.0125,'silver',8); K.lathe([(.014,0),(.016,.012),(.006,.045),(.001,.055)],m@T(0,h+.205,0),'silver',10)
    for i in range(8): a=i*45*D; t=np.linspace(.06,1,K.n(8,5)); g=np.stack([np.array(row(x)(np.array([a]))).ravel() for x in t]); K.tube(ap(m,np.c_[np.sin(a)*g[:,0],g[:,1]-.012,np.cos(a)*g[:,0]]),.0055,'silver',4); K.ball(m@T(np.sin(a)*g[-1,0]*1.01,g[-1,1]-.006,np.cos(a)*g[-1,0]*1.01),.011,'silver',7); K.tube(ap(m,np.array([[0,.115,0],[np.sin(a)*.235,h+.135,np.cos(a)*.235]])),.0045,'silver',4)
@world('citylights','neck')
def citylights(K):
    f=Nk(K); K.ink('wire','#2c3350','plastic'); K.ink('cap','#3c4468','plastic'); C=['#ffd95c','#ff8fb8','#7fe0ff','#ffb35c','#a8f08a']; [K.ink('b%d'%i,c,'light',i==0) for i,c in enumerate(C)]; [K.ink('h%d'%i,c,'clear') for i,c in enumerate(C)]; r=float(f.r(0,-.05)); n=2*int(round(np.pi*r/.105)); sag=lambda a:.020*np.abs(np.sin(a*D*n/2)); y0=hang(-.055,.012); y=lambda a:y0(a)-.024+sag(a); loop(K,f,y,.020,.0095,None,'wire',110)
    for i in range(n):
        a=360*i/n; L=lie(f,a,float(y(a))+.005,float(y(a))-.10,.030,0) if not 62<side(a)<118 else f.M(a,float(y(a)),.040,up=25); K.lathe([(.001,.010),(.017,.010),(.019,-.016),(.015,-.022)][::-1],L,'cap',12); k=1. if i%2==0 else .84
        K.lathe([(.001,-.094*k),(.020,-.088*k),(.032,-.068*k),(.033,-.052*k),(.022,-.030),(.014,-.018)],L,'b%d'%(i%5),16); K.ball(L@T(0,-.060*k,0),.048,'h%d'%(i%5),10)
# ------------------------------------------------------------------ 9 the detective's room
@world('quill','ear')
def quill(K):
    K.ink('vane','#fffaf2','petal',True); K.ink('vane2','#dfe7f5','petal',True); K.ink('shaft','#f3e2b8','wood'); gold(K); K.ink('inkk','#2b3f8f','glass'); m=temple(K,.012 if K.b.n in('kiki','maggie') else -.002,*STICK(K,-38)); m=T(*(m[:3,3]+[-.075,-.075,.06]))@R('z',-24)@R('y',12) if K.b.kind=='face' and K.b.n in('finn','lumi','sunny','kiki','maggie') else m; t=np.linspace(0,1,K.n(16,8));      # on a round head it lies along the side: in the profile picture it turns its flat side to the front P=np.c_[.075*np.sin(t*1.9)*t,-.150+t*.60,.012*t]; K.tube(ap(m,P),np.linspace(.0105,.0035,len(P)),'shaft',K.n(7,5))
    n=K.n(17,9,30)
    for s in (1,-1):
        for i in range(n):
            u=mix(.30,.975,i/(n-1)); p=np.array([.075*np.sin(u*1.9)*u,-.150+u*.60,.012*u]); L=.118*np.sin(np.pi*np.clip((u-.22)/.80,0,1)**.8)**.6*(1. if s>0 else .80)+.012; L=L*.55 if (i in (5,6) and s<0) else L; K.blade(m@T(*p)@R('z',-s*mix(62,24,i/(n-1))-6*u*4),L,.036*17/n,'vane' if i%3 else 'vane2',.010,.25,.12,.22,(6,4))
    K.lathe([(.0135,0),(.0125,-.022),(.007,-.050),(.001,-.072)],m@T(0,-.146,0),['gold','gold','inkk'],10)
@world('magnifier','neck')
def magnifier(K):
    f=Nk(K); K.ink('ribbon','#7b4bb0','cloth',True); gold(K); K.ink('wood','#8f4b2e','wood'); K.ink('lens','#d5f0f7','clear'); K.ink('shine','#ffffff','light'); y=vhang(-.12,.01,62); loop(K,f,y,.018,.007,.020,'ribbon',80); m=lie(f,0,-.13,-.40,.022,-16)@T(0,-.115,.006); K.lathe([(.088,-.014),(.106,-.014),(.110,-.006),(.110,.010),(.104,.016),(.090,.016),(.086,.008),(.086,-.008),(.088,-.014)],m@R('x',90),'gold',40); K.lathe([(.001,.012),(.05,.0095),(.088,.002),(.05,-.0055),(.001,-.008)][::-1],m@R('x',90),'lens',30)
    a=np.linspace(118,165,K.n(8,5))*D; K.tube(ap(m@T(0,0,.012),np.c_[np.cos(a)*.066,np.sin(a)*.066,0*a]),.0055,'shine',5); K.lathe([(.017,-.108),(.019,-.120),(.014,-.128),(.022,-.140),(.024,-.190),(.021,-.232),(.012,-.240),(.001,-.241)][::-1],m,['wood']*4+['gold']*3,16); ringof(K,m@T(0,.124,.0)@R('y',60),.019,.0065,'gold',14,6)
# ------------------------------------------------------------------ 10 the train
@world('funnel','head')
def funnel(K):
    K.ink('iron','#3b4356','shell',True); K.ink('red','#e2413c','shell'); gold(K); K.ink('hole','#1e1b22','stone'); K.ink('puff','#ffffff','cloth'); K.ink('puff2','#e6edf6','cloth'); m=top(K,.035,.98)
    K.lathe([(.001,0),(.165,0),(.172,.008),(.165,.022),(.120,.046),(.098,.075),(.092,.110),(.092,.205),(.100,.220),(.150,.262),(.160,.275),(.160,.300),(.148,.306),(.128,.300),(.110,.262),(.001,.240)],m,['iron','iron','gold','iron','iron','iron','iron','iron','iron','red','red','gold','iron','hole','hole'],36); ringof(K,m@T(0,.150,0)@R('x',90),.095,.012,'gold',30,7); [K.ball(m@R('y',a)@T(0,.030,.150),.011,'gold',7) for a in range(0,360,45)]
    B=[(0,.345,.0,.082),(.075,.375,-.01,.070),(-.070,.385,.015,.074),(.010,.435,-.02,.088),(.090,.470,-.06,.062),(-.055,.500,-.05,.060),(.045,.545,-.09,.050),(.10,.600,-.13,.032)]; K.field(lambda p:melt(.030,*[ell(p,(x,y,z),(r,r*.92,r)) for x,y,z,r in B]),(-.17,.24,-.18),(.19,.65,.12),.0165,lambda c:np.where(c[:,1]<.36,'puff2','puff').astype(object),m=m)
@world('suitcase','body')
def suitcase(K):
    K.ink('case','#c0723c','plastic',True); K.ink('case2','#93502a','plastic',True); K.ink('belt','#6b3a22','plastic'); gold(K); C=['#4aa8ec','#f7c531','#f4695c','#4fcfa0','#fff6e6']; [K.ink('s%d'%i,c,'paper') for i,c in enumerate(C)]; k=dict(sunny=.70,finn=.84).get(K.b.n,1.); m=back(K,MID[K.b.n]-.01,.085*k)@S(k); m=T(*dict(roo=(-.36,.30),maggie=(-.40,.24),wally=(-.44,.14)).get(K.b.n,(-.50,.10)),0)@m@R('y',180)@R('z',-12) if K.b.kind=='face' else m; [sling(K,'belt',.024,s=s,lean=.80) for s in (1,-1)]
    with on(K,back(K,MID[K.b.n])):
        K.box(m,.46,.33,.150,'case',.045); 
        for z in (-.052,.052): n=K.n(8,4); a=np.concatenate([np.linspace(0,90,n)+90*i for i in range(4)])*D; c=np.repeat([[1,1],[-1,1],[-1,-1],[1,-1]],n,0); K.tube(ap(m,np.c_[c[:,0]*(.23-.045)+np.cos(a)*.047,c[:,1]*(.165-.045)+np.sin(a)*.047,0*a+z]),.0095,'case2',6,closed=True)
        for x in (-.13,.13): K.box(m@T(x,0,.0),.040,.342,.160,'belt',.012); K.box(m@T(x,.085,.082),.056,.044,.012,'gold',.006); K.box(m@T(x,.085,.089),.026,.022,.008,'belt',.003)
        K.tube(ap(m,spline(np.array([[-.062,.168,0],[-.056,.205,0],[0,.216,0],[.056,.205,0],[.062,.168,0]]),K.n(12,7))),.0145,'belt',8)
        for sx in (1,-1):
            for sy in (1,-1): K.ball(m@T(sx*.196,sy*.131,.052)@S(1,1,.8),.040,'gold',10)
        q=m@T(0,.035,.077); K.lathe([(.001,0),(.052,0),(.054,.004),(.001,.005)],q@R('x',90),'s0',22); star(q@T(0,0,.004),K,.036,.016,.004,'s1'); K.box(m@T(.018,-.085,.077)@R('z',-10),.115,.058,.008,'s4',.010); K.box(m@T(.018,-.100,.0815)@R('z',-10),.105,.020,.004,'s3',.004); K.ball(m@T(.045,-.080,.079)@S(1,1,.3),.014,'s2',8); K.slab(np.array([[-.03,-.02],[.03,-.02],[0,.032]]),m@T(-.192,-.030,.077)@R('z',14),.006,'s2',.002)
# ------------------------------------------------------------------ 11 the Mountain
@world('cloud','head')
def cloud(K):
    K.ink('cloud','#ffffff','cloth',True); K.ink('cloud2','#dfeaf7','cloth',True); C=['#f4695c','#f9a03f','#f7d94c','#6fcf6a','#4aa8ec','#9d84d8']; [K.ink('r%d'%i,c,'petal') for i,c in enumerate(C)]; m=top(K,.055)
    for i in range(6): r=.225-.0215*i; a=np.linspace(-8,188,K.n(28,14))*D; K.tube(ap(m@T(0,.115,-.035)@R('y',10),np.c_[np.cos(a)*r,np.sin(a)*r,0*a]),.0120,'r%d'%i,K.n(8,5))
    B=[(.24,.075,.02,.095),(.165,.100,.115,.092),(.05,.085,.175,.095),(-.08,.105,.165,.088),(-.185,.085,.085,.098),(-.245,.075,-.03,.085),(-.17,.10,-.13,.090),(-.04,.09,-.175,.092),(.10,.10,-.165,.090),(.205,.085,-.085,.088),(.215,.145,.035,.070),(-.205,.150,.01,.072)]; K.field(lambda p:melt(.035,*[ell(p,(x,y,z),(r,r*.80,r)) for x,y,z,r in B]),(-.36,-.02,-.30),(.36,.24,.30),.0185,lambda c:np.where(c[:,1]<.055,'cloud2','cloud').astype(object),m=m)
@world('fruits','neck')
def fruits(K):
    f=Nk(K); K.ink('vine','#5f8f3a','leaf'); K.ink('leaf','#74b84a','leaf',True); K.ink('stem','#6b4a2c','wood'); [K.ink(n,c,s) for n,c,s in (('apple','#e5443c','shell'),('orange','#f7932e','shell'),('lemon','#f9d93f','shell'),('grape','#7d55c7','shell'),('pear','#b6cf4a','shell'),('plum','#5b4bb0','shell'),('peach','#ffb08a','petal'),('cherry','#c9213c','shell'),('fig','#7b3f63','petal'),('pome','#c93a4c','shell'),('olive','#8fa03a','shell'),('date','#a5602c','shell'),('blush','#f2705e','petal'))]; k=dict(sunny=.72,roo=.80,wally=.78,finn=.92,wommy=.90,paddy=.80).get(K.b.n,1.); y=hang(-.050,.015); loop(K,f,y,.018,.0125,None,'vine',80); names=['date','plum','lemon','grape','apple','pear','pome','orange','cherry','peach','olive','fig']; r=float(f.r(0,-.08)); st=min(11.5,math.degrees(.078*k/r)*.80)
    for i,n in enumerate(names):
        a=(i-5.5)*st; yy=float(y(a))-(.040 if i%2 else .092)*k; m=f.M(a,yy,(.052 if i%2 else .058)*k,roll=(-1)**i*7)@S(k*1.02); R_=.044; top_=.040
        if n in('apple','orange','peach','pome','plum'): K.ball(m@S(1,.94,.95),R_,n,14)
        if n=='pome': K.lathe([(.010,0),(.016,.016),(.010,.012)],m@T(0,-.050,0)@R('x',180)@T(0,-.006,0),n,8)
        if n=='peach': K.ball(m@T(.014,.006,.010)@S(1,.94,.9),.036,'blush',12)
        if n=='lemon': K.ball(m@S(.82,1.12,.82),R_,n,14); K.ball(m@T(0,-.048,0),.011,n,7)
        if n=='pear': K.lathe([(.001,-.050),(.030,-.047),(.043,-.028),(.042,-.008),(.028,.016),(.018,.038),(.001,.046)],m,n,16)
        if n in('olive','date'): K.ball(m@S(.66,1.1,.66),R_*.92,n,12); K.ball(m@T(.030,.012,-.008)@R('z',-25)@S(.6,1.,.6),R_*.78,n,11)
        if n=='fig': K.lathe([(.001,-.048),(.028,-.044),(.043,-.022),(.038,.002),(.018,.028),(.009,.046),(.001,.048)],m,n,14)
        if n=='grape': [K.ball(m@T(gx,gy,gz),.0185,n,8) for gx,gy,gz in ((-.026,.018,0),(0,.020,.010),(.026,.018,0),(-.014,-.006,.010),(.014,-.006,.010),(0,-.030,.008),(0,-.002,-.012),(0,-.050,.004))]
        if n=='cherry': [K.ball(m@T(s*.024,-.014-.008*s,0),.0275,n,11) for s in (1,-1)]; [K.tube(ap(m,np.array([[s*.024,.004,0],[s*.012,.03,0],[0,.052,-.004]])),.0036,'stem',4) for s in (1,-1)]
        else: K.tube(ap(m,np.array([[0,.034,0],[.002,.058,-.006]])),.0050,'stem',5)
        K.blade(m@T(0,.044,.002)@R('z',(-1)**i*68)@R('x',-12),.060,.018,'leaf',.010,.4,.3,.15,(6,4))
    for a in range(70,292,18):
        if not 62<side(a)<118: K.blade(f.M(a,float(y(a)),.024,roll=90+(a%36)*2)@R('x',10),.080,.024,'leaf',.010,.4,.3,.15,(6,4))
# ------------------------------------------------------------------ 12 the lodge
@world('snowglobe','head')
def snowglobe(K):
    K.ink('base','#8f4b2e','wood',True); K.ink('base2','#6f3621','wood',True); gold(K); K.ink('glass','#d9f1fb','clear'); K.ink('snow','#ffffff','petal'); K.ink('log','#b9713e','wood'); K.ink('log2','#97572c','wood'); K.ink('win','#ffd95c','light'); K.ink('tree','#3f9a63','leaf'); K.ink('tree2','#2f7f50','leaf'); K.ink('shine','#ffffff','light'); m=top(K,.035); c=.255; R0=.195
    K.lathe([(.001,0),(.190,0),(.200,.010),(.196,.034),(.178,.048),(.172,.070),(.180,.080),(.176,.094),(.150,.100),(.001,.100)],m,['base','base','base2','base','base','gold','gold','base2','base2'],40); K.box(m@T(0,.040,.186)@R('x',-8),.11,.034,.010,'gold',.005)
    K.lathe([(.001,.150),(.09,.146),(.150,.120),(.158,.100)][::-1],m,'snow',32); a=np.linspace(-52,90,K.n(20,11))*D; K.lathe(np.c_[np.cos(a)*R0,c+np.sin(a)*R0],m,'glass',40,80)
    h=m@T(-.012,.145,.0)@R('y',-22); K.box(h@T(0,.035,0),.120,.075,.085,'log',.004); [K.box(h@T(0,.010+.018*i,.044),.126,.010,.008,'log2',.003) for i in range(4)]; K.slab(np.array([[-.066,0],[.066,0],[0,.060]]),h@T(0,.068,0),.086,'log',.002); [K.box(h@T(s*.036,.104,0)@R('z',-s*42),.105,.020,.118,'snow',.008) for s in (1,-1)]; K.box(h@T(-.028,.036,.048),.028,.030,.006,'win',.003); K.box(h@T(.026,.026,.048),.026,.048,.006,'log2',.003); K.box(h@T(.040,.125,-.01),.020,.050,.020,'log2',.003)
    for x,z,k in ((.105,.030,1.),(-.112,.045,.85),(.070,-.090,1.15),(-.080,-.085,1.05)):
        q=m@T(x,.135,z)@S(k); [K.lathe([(.001,.062),(.034-.008*i,.0)][::-1],q@T(0,.012+.030*i,0),'tree' if i%2==0 else 'tree2',12) for i in range(3)]; K.lathe([(.001,.026),(.011,.0)][::-1],q@T(0,.112,0),'snow',9)
    rn=np.random.default_rng(6)
    for i in range([10,26,50][K.q]): v=nrm(rn.normal(size=3))*rn.uniform(.55,.90)*R0; v[1]=abs(v[1])*.95-.02; K.ball(m@T(v[0],c+v[1],v[2]),.0062,'snow',5)
    b=np.linspace(118,160,K.n(9,5))*D; K.tube(ap(m@T(0,c,0)@R('y',24),np.c_[np.cos(b)*0+np.cos(b)*R0*.80,np.sin(b)*R0*.80,0*b+R0*.62]),.0075,'shine',6)
def fluff(K,m,r,ink,ink2):
    K.field(lambda p:(np.linalg.norm(p,axis=1)-r)-.075*r*(np.sin(p[:,0]*46+1)*np.sin(p[:,1]*43+2)+np.sin(p[:,2]*49)*np.sin(p[:,0]*41+p[:,1]*37)),(-r*1.25,)*3,(r*1.25,)*3,[.0145,.0088,.008][K.q],lambda c:np.where(np.sin(c[:,0]*46+1)*np.sin(c[:,1]*43+2)+np.sin(c[:,2]*49)*np.sin(c[:,0]*41+c[:,1]*37)<-.45,ink2,ink).astype(object),m=m@S(1,1,.72))
@world('earmuffs','ear')
def earmuffs(K):
    K.ink('fluff','#ff9fb8','cloth',True); K.ink('fluff2','#ee7f9e','cloth',True); K.ink('band','#fff6ea','plastic'); f=H(K); a0,y0=dict(sunny=(88,-.115),kiki=(82,-.12),maggie=(84,-.125),finn=(86,-.16),lumi=(88,-.16),koda=(62,-.17),wommy=(74,-.15),paddy=(76,-.17),roo=(84,-.12),wally=(84,-.12))[K.b.n]; r=dict(sunny=.098,roo=.085,wally=.085,kiki=.10,maggie=.10).get(K.b.n,.118); K.crest=dict(sunny=.8,kiki=.45).get(K.b.n)
    A,B=[f.on(s*a0,.030,y0) for s in (1,-1)]; mid=(A+B)/2; tp=np.array([0,crown(K,0,TOP[K.b.n][0])+.022,TOP[K.b.n][0]]); u=(A-B)/2; v=tp-mid; t=np.linspace(0,180,K.n(40,30)); P=[]; up=.018 if K.q or K.b.n in('roo','wally') else .026
    for x in t:
        d=u*math.cos(x*D)+v*math.sin(x*D); L=np.linalg.norm(d); d/=L; q=K.b.head.ray_cast(Vector(mid+d*1.5),Vector(-d))[0]; P.append(mid+d*max(L*.9,(np.array(q[:])-mid)@d+up if q else L))
    P=ni.gaussian_filter1d(np.array(P),1.2,axis=0,mode='nearest'); K.tube(P,.022,'band',K.n(8,5),up=nrm(P-mid),flat=.45); [fluff(K,f.M(s*a0,y0,.045),r,'fluff','fluff2') for s in (1,-1)]
# ------------------------------------------------------------------ 13 the blossom valley
@world('branches','head')
def branches(K):
    K.thrift=True; f=H(K); K.ink('bark','#8a5a44','wood'); K.ink('bark2','#6f4433','wood'); K.ink('petal','#ffb7cf','petal',True); K.ink('petal2','#ffdbe7','petal',True); K.ink('core','#f7c93b','petal'); K.ink('leaf','#8fcf6a','leaf'); K.crest=dict(sunny=.8,kiki=.45).get(K.b.n); rnd=np.random.default_rng(8); y=lambda a:mix(.055,.0,sm(30,150,side(a))); s0=TOP[K.b.n][1]
    for ph in (0,np.pi): loop(K,f,lambda a:y(a)+.012*np.sin(a*D*7+ph),tucked(K,y,lambda a:.018+.008*np.cos(a*D*7+ph)),.0125,None,'bark' if ph else 'bark2',90)
    spots=[]
    def branch(m,L,r,lev):
        w=np.array([[0,0,0],[.12*L*rnd.uniform(-1,1),L*.5,.03],[.18*L*rnd.uniform(-1,1),L,.02]]); P=ap(m,spline(w,K.n(8,4))); K.tube(P,np.linspace(r,r*.55,len(P)),'bark',K.n(7,5)); spots.append((P[-1],m))
        if lev==0: return
        spots.append((P[len(P)//2],m)); s1=rnd.choice([-1,1])
        for s,h in ((s1,.38),(-s1,.62)): q=np.eye(4); q[:3,:3]=m[:3,:3]; q[:3,3]=P[int(h*(len(P)-1))]; branch(q@R('z',-s*rnd.uniform(34,52)),L*rnd.uniform(.46,.60),r*.66,lev-1)
    a0=dict(roo=22,wally=20,koda=34,wommy=30).get(K.b.n,46)
    for s in (1,-1): branch(f.M(s*a0,float(y(a0)),.012,up=12,roll=-s*30),.34*s0,.022*s0,2)
    for i,(p,m) in enumerate(spots):
        q=np.eye(4); q[:3,:3]=m[:3,:3]; q[:3,3]=p; K.flower(q@R('y',rnd.uniform(-50,50))@R('x',rnd.uniform(-50,10))@T(0,0,.010),(.056 if i%3 else .064)*s0,'petal' if i%2 else 'petal2',5,.40,k=(5,4),cr=.17) if i%5 else K.blade(q@R('z',rnd.uniform(-80,80)),.07*s0,.022*s0,'leaf',.01,.5,.3,.15,(5,4))
    o=tucked(K,y,.03)
    for a in (-22,0,22,-78,78,150,-150):
        if callable(o) and float(o(np.array([a]))[0])<.026: continue      # an ear stands there
        K.flower(f.M(a,float(y(a)),.030),.052*s0,'petal' if a%4 else 'petal2',5,.40,k=(5,4),cr=.17)
@world('petalcape','body')
def petalcape(K):
    K.thrift=True; K.ink('p0','#ffc3d6','petal',True); K.ink('p1','#ffdfe9','petal',True); K.ink('p2','#ff9fbd','petal',True); K.ink('under','#f7a9c2','cloth',True); K.ink('leaf','#8fcf6a','leaf'); K.ink('core','#f7c93b','petal'); M,nl=capecut(K,(.62,.56)); wear(K,plain(M,'under'),.016,'under','under'); V=M['V']; N=M['N']; b=cKDTree(V); lo,hi=V[:,1].min(),nl; rows=[4,6,9][K.q]
    for r in range(rows):
        h=mix(lo+.055,hi-.030,r/(rows-1)); z=Z0[K.b.n]; band=np.abs(V[:,1]-h)<.035; 
        if band.sum()<4: continue
        ang=AX(V[band],z); aa=side(ang).min(); R_=np.median(np.hypot(V[band][:,0],V[band][:,2]-z)); n=max(5,int((180-aa)*2*D*R_/(.088 if K.q else .13))); st=(360-2*aa)/n
        for i in range(n+(r%2)):
            a=aa+(i+(0 if r%2 else .5))*st; d=np.array([np.sin(a*D),0,np.cos(a*D)]); j=b.query(np.array([0,h,z])+d*R_)[1]
            if np.linalg.norm(V[j]-(np.array([0,h,z])+d*R_))>.12: continue
            nn=nrm(N[j]*np.array([1,.5,1])); dn=nrm(np.array([0,-1,0])-nn*(-nn[1])); m=np.eye(4); m[:3,:3]=np.c_[np.cross(dn,nn),dn,nn]; m[:3,3]=V[j]+nn*(.024)
            with on(K,V[j]): K.blade(m@R('z',(-1)**i*5)@T(0,-.045,0)@R('x',9),.135 if K.q else .16,.058 if K.q else .080,'p%d'%((i*2+r)%3),.012,-.1,.25,.10,(8,6) if K.q==2 else (6,5))
    r_=K.b.rest; gap=.072 if K.q else .11
    for si in 'LR':      # petals down the sleeves as well, from the edge up
        if K.b.n in('sunny','kiki','maggie'): break
        A,H=np.array(r_['arm'+si]),np.array(r_['hand'+si]); ax=nrm(H-A); at_=np.where((M['arm']>.40)&(np.sign(A[0])*V[:,0]>0))[0]; at_=at_[np.argsort(-((V[at_]-A)@ax))]; got=[]
        for j in at_:
            if any(np.linalg.norm(V[j]-g)<gap for g in got): continue
            got.append(V[j]); nn=nrm(N[j]); dn=nrm(ax-nn*(ax@nn)); m=np.eye(4); m[:3,:3]=np.c_[np.cross(dn,nn),dn,nn]; m[:3,3]=V[j]+nn*.022
            with on(K,V[j]): K.blade(m@R('z',(-1)**len(got)*7)@T(0,-.045,0)@R('x',9),.105 if K.q else .13,.046 if K.q else .064,'p%d'%(len(got)%3),.012,-.1,.25,.10,(8,6) if K.q==2 else (6,5))
    cord(K,nl-.004,.018,'under',.020); q=Ft(K,0,nl-.030,.045)
    with on(K,q): K.flower(q,.075,'p2',5,.40,k=(7,6)); [K.blade(q@R('z',s*105)@T(0,.03,-.005),.080,.024,'leaf',.01,.5,.3,.15,(6,4)) for s in (1,-1)]
# ------------------------------------------------------------------ 14 the library
@world('openbook','head')
def openbook(K):
    K.ink('cover','#b8323c','plastic',True); K.ink('cover2','#8e2430','plastic',True); K.ink('page','#fff6e0','paper'); K.ink('line','#e3d2ac','paper'); gold(K); K.ink('rib','#4aa8ec','cloth'); m=top(K,.0,1.02)
    for s in (1,-1):
        q=m@T(0,.066,0)@R('z',-s*17)@T(s*.150,0,0)
        K.box(q@R('x',-90),.310,.400,.022,'cover',.014); K.box(q@T(-s*.006,-.032,0)@R('x',-90),.285,.375,.046,'page',.008); [K.box(q@T(-s*.006,-.018-.010*i,0)@R('x',-90),.289,.379,.0022,'line',.008) for i in range(4)] if K.q else None
        g=q@T(s*.006,.0125,0)@R('x',-90); e=np.array([[-.122,-.165],[.122,-.165],[.122,.165],[-.122,.165]]); K.tube(ap(g,np.c_[np.array([mix(e[i],e[(i+1)%4],t) for i in range(4) for t in np.linspace(.04,.96,K.n(6,3))]),np.zeros(4*K.n(6,3))]),.0050,'gold',5,closed=True); digits(K,g@R('z',-s*90),.12,.0085,'gold') if s>0 else star(g,K,.055,.024,.008,'gold')
    K.tube(ap(m,np.array([[0,.071,-.200],[0,.077,0],[0,.071,.200]])),.021,'cover2',K.n(10,6)); P=spline(np.array([[0,.050,.185],[.004,.030,.225],[-.006,-.050,.235],[.010,-.130,.240]]),K.n(12,6)); K.tube(ap(m,P),.020,'rib',6,up=[0,0,1.],flat=.18)
@world('bookworm','ear')
def bookworm(K):
    K.ink('worm','#8fd14f','petal',True); K.ink('worm2','#6fb23a','petal',True); K.ink('belly','#e9f7b8','petal'); K.ink('white','#ffffff','plastic'); K.ink('eye','#26222b','plastic'); gold(K); K.ink('blush','#ff9f8a','petal'); K.ink('hat','#33508f','cloth'); m=temple(K,-0.022,0,0,.0); W=[(-.115,-.030,.046),(-.070,.020,.049),(-.018,.045,.051),(.030,.030,.052),(.052,.072,.050)]
    for i,(x,y,r) in enumerate(W): K.ball(m@T(x,y,r*.70),r,'worm' if i%2==0 else 'worm2',14); [K.ball(m@T(x+s*.018,y-r*.80,r*.95),.0115,'worm2',7) for s in (1,-1)] if i<4 else None
    q=m@T(.066,.138,.060)@R('y',-6); K.ball(q,.064,'worm',18)
    for s in (1,-1): K.ball(q@R('y',s*22)@T(0,.010,.050)@S(1,1.1,.6),.021,'white',12); K.ball(q@R('y',s*21)@T(0,.009,.0600)@S(1,1.1,.6),.0115,'eye',9); K.ball(q@R('y',s*21)@T(-.004,.014,.0670),.0038,'white',5); ringof(K,q@R('y',s*22)@T(0,.010,.063),.0265,.0045,'gold',20,5); K.ball(q@R('y',s*44)@T(0,-.022,.054)@S(1,.7,.5),.012,'blush',8); K.tube(ap(q,spline(np.array([[s*.020,.055,.01],[s*.032,.090,.015],[s*.050,.105,.015]]),K.n(6,4))),.0050,'worm2',5); K.ball(q@T(s*.050,.105,.015),.0115,'worm2',8)
    K.tube(ap(q,np.array([[-.010,.014,.066],[0,.018,.069],[.010,.014,.066]])),.0040,'gold',4); a=np.linspace(215,325,K.n(8,5))*D; K.tube(ap(q,np.c_[np.cos(a)*.017,np.sin(a)*.012-.018,0*a+.0625]),.0038,'eye',4)
# ------------------------------------------------------------------ 15 Stamp's hall
@world('bigstamp','head')
def bigstamp(K):
    K.ink('wood','#e0a25a','wood',True); K.ink('wood2','#b9783a','wood',True); K.ink('rub','#d8323c','rubber'); K.ink('paper','#fff8ea','paper'); K.ink('red','#d8323c','paper'); gold(K); m=top(K,.030); sq=lambda A,B,y:(lambda a:(1/(np.abs(np.sin(a)/A)**7+np.abs(np.cos(a)/B)**7)**(1/7),y+0*a)); wavy(K,m,[sq(.02,.015,-.02),sq(.10,.07,-.02),sq(.178,.123,-.02),sq(.181,.126,-.005),sq(.181,.126,.034),sq(.10,.07,.036)],'rub',64); K.box(m@T(0,.076,0)@R('x',90),.385,.275,.084,'wood',.030); K.box(m@T(0,.123,0)@R('x',90),.350,.240,.016,'wood2',.026)
    K.lathe([(.075,.128),(.078,.140),(.050,.152),(.038,.180),(.036,.215),(.052,.262),(.078,.300),(.090,.340),(.084,.378),(.056,.404),(.001,.412)],m,['gold','gold']+['wood']*8,32); K.box(m@T(0,.076,.1385),.190,.060,.006,'paper',.008); digits(K,m@T(0,.076,.1430),.046,.0055,'red')
@world('waxseal','neck')
def waxseal(K):
    f=Nk(K); K.ink('ribbon','#33508f','cloth',True); K.ink('wax','#d8323c','leaf'); K.ink('wax2','#b3222e','leaf'); y=vhang(-.12,.01,62); loop(K,f,y,.018,.008,.024,'ribbon',80); m=lie(f,0,-.12,-.36,.026,0)@T(0,-.105,0)
    for s,L in ((1,.215),(-1,.195)): o=np.array([[-.030,.0],[.030,.0],[.034,-L],[0,-L+.030],[-.034,-L]]); K.slab(o,m@T(s*.012,-.02,-.010)@R('z',s*15),.010,'ribbon',.003)
    n=K.n(48,24,110); a=np.arange(n)*2*np.pi/n; e=.108*(1+.035*np.sin(3*a+1)+.030*np.sin(7*a)+.018*np.sin(11*a+2)); K.slab(np.c_[np.cos(a)*e,np.sin(a)*e],m@T(0,0,.004),.032,'wax',.013); K.lathe([(.076,0),(.080,.007),(.074,.010),(.070,.004)],m@T(0,0,.0185)@R('x',90),'wax2',36); digits(K,m@T(0,0,.0225),.088,.0085,'wax2')
# ------------------------------------------------------------------ never sold, only given
@world('waterdrop','head')
def waterdrop(K):
    f=H(K); silver(K); K.ink('drop','#6fd3f7','clear',True); K.ink('deep','#3aa8e8','glass',True); K.ink('shine','#ffffff','light'); y=lambda a:mix(.030,-.035,sm(20,150,side(a)))-.030*np.exp(-(side(a)/9)**2); loop(K,f,y,.012,.010,None,'silver',80)
    for a in range(16,170,14): [K.ball(T(*f.on(s*a,.022,float(y(np.array(float(a)))))),.0135 if a%28==16 else .0095,'deep',8) for s in (1,-1)]
    m=f.M(0,.020,.045); p=np.array([(.001,-.075),(.034,-.066),(.053,-.040),(.054,-.014),(.040,.018),(.020,.052),(.008,.078),(.001,.094)]); K.lathe(p*1.12,m,'drop',26); K.lathe(p*.62-np.array([0,.012]),m,'deep',18); K.ball(m@T(-.020,-.020,.046)@R('z',20)@S(.6,1.3,.4),.012,'shine',8); ringof(K,m@T(0,.098,-.010)@R('y',60),.013,.005,'silver',12,5)
@world('whitestone','neck')
def whitestone(K):
    f=Nk(K); K.ink('cord','#8fa6c4','cloth',True); K.ink('stone','#ffffff','pearl'); K.ink('mark','#e8c25a','gold'); gold(K); y=vhang(-.115,.01,64); loop(K,f,y,.018,.010,None,'cord',80); m=lie(f,0,-.12,-.29,.034,0)@T(0,-.092,0)@R('z',-8)
    K.field(lambda p:(np.linalg.norm(p/np.array([.092,.080,.040]),axis=1)*(1+.03*np.sin(p[:,0]*26+1)+.03*np.sin(p[:,1]*24))-1)*.040,(-.105,-.095,-.048),(.105,.095,.048),.0115,'stone',m=m); [K.tube(ap(m,np.c_[np.linspace(-x,x,K.n(9,5)),yy+.004*np.sin(np.linspace(0,9,K.n(9,5))+yy*90),.0405-.0*yy-3.6*np.linspace(-x,x,K.n(9,5))**2-3.*yy**2+0*np.linspace(0,1,K.n(9,5))]),.0040,'mark',4) for x,yy in ((.034,.018),(.044,-.003),(.026,-.024))]; ringof(K,m@T(0,.086,0)@R('y',65),.018,.0060,'gold',14,6)
@world('harp','body')
def harp(K):
    gold(K); K.ink('gold2','#c98f1c','gold'); K.ink('str','#fff8e0','silver'); K.ink('strap','#5b4bb0','cloth',True); k=dict(sunny=.70,finn=.82).get(K.b.n,1.); m=back(K,MID[K.b.n]+.05,.055*k,-16)@S(k); sling(K,'strap',.026,s=-1)
    with on(K,back(K,MID[K.b.n])):
        for s in (1,-1): P=spline(np.array([[s*.02,-.215,0],[s*.125,-.180,0],[s*.165,-.060,0],[s*.120,.070,0],[s*.135,.190,0],[s*.205,.255,0]]),K.n(24,12)); K.tube(ap(m,P),np.linspace(.031,.019,len(P)),'gold',K.n(10,6)); a=np.linspace(0,300,K.n(12,7))*D; K.tube(ap(m,np.c_[s*(.205+.030*np.sin(a)*1.),.255+.030-.030*np.cos(a),0*a]),.0135,'gold',K.n(8,5))
        K.tube(ap(m,np.array([[-.160,.170,.0],[0,.180,.0],[.160,.170,.0]])),.017,'gold2',K.n(8,5)); K.ball(m@T(0,-.205,0)@S(1.25,.7,.9),.060,'gold2',14); K.box(m@T(0,-.130,.012),.150,.030,.020,'gold2',.008)
        for x in np.linspace(-.075,.075,7 if K.q else 5): K.tube(ap(m,np.array([[x*.85,-.130,.022],[x*1.2,.172,.018]])),.0038,'str',4); K.ball(m@T(x*1.2,.182,.016),.0095,'gold',6)
@world('linen','body')
def linen(K,cloth=('#ffffff','linen'),hem_=('#f0cf7a','gold'),rich=0):
    K.ink('linen',*cloth); K.ink('hem',*hem_); S0=skin(K); b=K.b; y0=S0['V'][:,1].min(); hem=max(y0+.02,dict(sunny=.13,finn=.16,maggie=.30,kiki=.24).get(b.n,.20)); M=relax(cuts(S0,under(K,.03,.12,NL[b.n]+.01),at(MID[b.n]-.05),armhole(.46) if b.n in('sunny','kiki','maggie') else armhole(.85) if b.n=='finn' else wrist_(K,.66)),4); flare=lambda V,M:.024+.050*sm(.60,hem,V[:,1])*np.clip(1-1.6*M['arm'],0,1)+.010*np.clip(1-3*M['arm'],0,1)*sm(.75,hem,V[:,1])*np.sin(AX(V)*D*11); p=wear(K,plain(M,'linen'),flare,'linen','hem'); trim(K,p,.013,'hem',step=.03); K.thick=.030
    F_=K.b.frame('body',[0,MID[b.n]-.02,Z0[b.n]],0); a=np.linspace(0,360,K.n(56,28,130),endpoint=False); K.tube(F_.on(a,.050 if b.n=='lumi' else .036,0*a),.036 if rich else .024,'hem',K.n(8,5),closed=True,up=nrm(F_.on(a,.05,0*a)-F_.p(a,0*a,0*a)),flat=.35)
    n=K.n(84,36,168); a=np.linspace(0,360,n,endpoint=False); w0=F_.on(a,.030,0*a); c=w0.mean(0); t_=np.linspace(0,1,K.n(14,7)); L_=[]   # the skirt hangs free, so it stays a robe and never two trouser legs
    # over the thighs and, where a tail is large, over its root: never inside the body, and never narrower again on the way down
    back=dict(roo=.47,wally=.50,paddy=.46,kiki=.37,sunny=.27,maggie=.46).get(b.n); big=back is not None; d=nrm((w0-c)*[1,0,1]); r0=np.linalg.norm((w0-c)*[1,0,1],axis=1); hems=mix(hem,back,sm(95,165,np.abs((a+180)%360-180))) if big else hem+0*a; last=0*a
    def thick(y):
        o=np.zeros(n)
        for i in range(n): h=b.body.ray_cast(Vector((c[0]+d[i,0]*1.6,y[i],c[2]+d[i,2]*1.6)),Vector(-d[i]))[0]; o[i]=0 if h is None else math.hypot(h.x-c[0],h.z-c[2])
        return o if big else np.where(o>r0*1.45,0,o)      # a small tail looks out under the hem
    for t in t_:
        f=1+.17*t**.8+.030*t*np.sin(a*D*14); y=mix(w0[:,1],hems,t); q=thick(y); q=np.where(q>0,q+mix(.022,.034,min(1,t*4)),0); q=np.maximum(q,ni.gaussian_filter1d(ni.maximum_filter1d(q,max(3,n//28),mode='wrap'),n/60,mode='wrap')); r=np.maximum(r0*f,q); r=np.maximum(r,last) if big else r; last=r; P=np.c_[c[0]+d[:,0]*r,y,c[2]+d[:,2]*r+.02*t]; L_.append(P)
    K.add(np.concatenate(L_),grid(len(L_),n,True)[:,::-1],'linen',75); K.tube(L_[-1],.021 if rich else .013,'hem',K.n(8,5),closed=True)
    if rich: i_=int(len(L_)*.80); K.tube(L_[i_]+(L_[i_]-c)*[.012,0,.012],.011,'hem',K.n(6,4),closed=True); return F_
