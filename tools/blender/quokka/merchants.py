"""merchants.py OUT [names] [full] : the thirteen quokkas' shops, hats and clothes, and the white dove of the lake. The owner, 29 Dec 2026: "maybe the merchant ... can be another
Australian animal", "Let's do quokkas". One body for the whole family (body.py, paint.py), another shade of the coat, other clothes and another shop on the back for each place."""
from kit import *
gold=lambda K:K.ink('gold','#e8b13a','gold')
# the shade of the coat, by which the picture of the skin is multiplied
COAT=dict(village=(1.,1.,1.),harvest=(1.16,1.09,1.),circuit=(.84,.80,.80),beach=(1.26,1.22,1.16),outback=(1.12,.92,.80),camp=(.94,.94,.90),bridge=(1.06,1.05,1.04),city=(.80,.78,.82),study=(.90,.86,.82),train=(1.04,.97,.92),lodge=(1.10,1.10,1.12),blossom=(1.22,1.12,1.10),library=(.98,.93,.93))
def packed(K):
    for p in K.parts: p['part']='pack'
M_={}; HATLESS=('city','blossom','library')
def merchant(n):
    def f(fn): M_[n]=fn; return fn
    return f
def spiral(K,m,inks,k=1.,R0=.36,turns=2.6,lean=0.):
    """a sea shell: a tube that winds up to a point"""
    n=K.n(110,44); u=np.linspace(0,1,n); a=u*turns*2*np.pi; w=(1-u)**1.15; r=R0*w*.62; P=np.c_[np.cos(a)*r,.0+.62*(1-w)*1.0,np.sin(a)*r]; R_=R0*.56*w+.012; q=ap(m@S(k),P); z=nrm(q[0]-q[2]); x=nrm(np.cross([0,1,.1],z)); M=np.eye(4); M[:3,:3]=np.stack([x,np.cross(z,x),z],1); M[:3,3]=q[0]; r_=R_[0]*k      # its mouth: a rounded lip and a hollow behind it
    K.lathe([(r_*.98,-.030),(r_*1.09,-.004),(r_*1.05,.022),(r_*.90,.024),(r_*.80,.004),(r_*.55,-.060),(.001,-.085)],M@R('x',90),['sh3','sh3','sh3','sh3',inks[-1],inks[-1]],K.n(30,16)); return K.tube(q,R_*k,inks[0],K.n(22,12),stripe=(lambda x:inks[int(x*len(inks)*9)%len(inks)]) if len(inks)>1 else None)
HOME=T(0,.60,-.30)@R('x',-34)
def shell_plain(K,c,c2,c3):
    K.ink('sh',c,'shell'); K.ink('sh2',c2,'shell'); K.ink('sh3',c3,'pearl'); m=HOME@T(0,-.12,0); spiral(K,m,['sh','sh','sh2'],1.22)
def bow(K,ink,ink2):
    f=Bo(K); q=f.M(0,.165,.034,up=-8); [K.blade(q@R('z',s*90),.105,.050,ink,.012,.0,.4,.30,(7,6)) for s in (1,-1)]; K.ball(q@T(0,0,.010)@S(1,1,.8),.024,ink2,12); round_neck(K,[ink2],.013,.0,dip=.028,fold=.05)
def bib(K,c,c2):
    """an apron: from the chest down over the belly, tied behind the neck and at the sides"""
    K.ink('ap',c,'cloth'); K.ink('ap2',c2,'cloth'); f=Bo(K); ny,nx=K.n(16,9),K.n(18,10); half=lambda t:mix(22,47,sm(.10,.42,t)); P=np.array([[f.on(half(i/ny)*(j/nx*2-1),.016+.012*sm(.5,1,i/ny)*(1+.5*math.cos(j/nx*5*math.pi)),.120-.315*i/ny) for j in range(nx+1)] for i in range(ny+1)]); K.add(P.reshape(-1,3),grid(ny+1,nx+1),'ap',80,flip=True)
    e=np.concatenate([P[0],P[1:,-1],P[-1,::-1][1:],P[::-1,0][1:-1]]); K.tube(e,.0085,'ap2',6,closed=True); q=np.array([f.on(x,.022,y) for x,y in ((-20,-.02),(-19,-.10),(0,-.11),(19,-.10),(20,-.02))]); K.tube(np.r_[q,q[:1]] if 0 else q,.006,'ap2',5); K.tube(np.array([q[0],f.on(0,.024,-.02),q[-1]]),.006,'ap2',5)
    n=Ne(K)
    for s in (1,-1): K.tube(np.r_[P[0,-1 if s>0 else 0][None],laid(K,[f.on(s*30,.012,.145),f.on(s*40,.012,.180),n.on(s*62,.012,.0),n.on(s*110,.012,.004),n.on(s*165,.012,.004)],.006)],.0085,'ap2',6); K.tube(np.r_[P[int(ny*.42),-1 if s>0 else 0][None],laid(K,[f.on(s*58,.012,-.055),f.on(s*90,.012,-.078),f.on(s*120,.012,-.078),f.on(s*150,.012,-.055)],.006)],.0085,'ap2',6)
def garland(K,cs,leaf):
    f=Ne(K); K.ink('gl',leaf,'leaf'); [K.ink(f'gf{i}',c,'petal') for i,c in enumerate(cs)]; K.ink('core','#f7c93b','petal'); round_neck(K,['gl'],.012,.0,dip=.030,fold=.05); n=K.n(16,12)
    for i in range(n):
        a=(i+.5)/n*360-180; K.flower(f.M(a,-.010-.040*math.cos(a*D/2)**2,.026,up=-10*math.cos(a*D),roll=i*40),.052,f'gf{i%len(cs)}',5,.42,k=(5,4))
        if K.q and i%2: [K.blade(f.M(a+s*11,-.012,.014,roll=-s*110),.055,.018,'gl',.01,.6,.3,.16,(5,4)) for s in (1,-1)]
def collar_(K,ink,line,knot):
    """a sailor's collar: a broad cloth round the shoulders, open in front, with a white line and a red knot"""
    f=Bo(K); n=Ne(K); nx=K.n(48,26); a=np.linspace(-158,158,nx+1); lo=lambda a:np.interp(np.abs(a),[0,14,40,75,110,150,180],[.060,.075,.110,.150,.135,.075,.060]); T_=np.linspace(0,1,K.n(6,4)); top=n.on(a,.012,.004+0*a); V=[]
    for t in T_: y=mix(.205,lo(a),t); q=f.on(a,.014+.010*t,y); V.append(mix(top,q,min(1,t*2.2)) if t<.46 else q)
    K.add(np.concatenate(V),grid(len(T_),nx+1),ink,80,flip=True); K.tube(f.on(a,.030,lo(a)+.018),.0055,line,5); q=f.M(0,.105,.034); [K.blade(q@R('z',180+s*24),.105,.028,knot,.010,.3,.3,.2,(6,5)) for s in (1,-1)]; K.ball(q,.024,knot,10)
def phones(K):
    f=Hd(K); L=len(K.parts); c=K.b.head; y0=1.005; h=[c.ray_cast(Vector((s*2,y0,.045)),Vector((-s,0,0)))[0] for s in (1,-1)]; W=abs(h[0].x); a=np.linspace(0,180,K.n(40,20)); P=[]
    for x in a:      # over the head from cup to cup, a little before the ears, on the fur all the way
        d=np.array([math.cos(x*D),math.sin(x*D),0]); o=np.array([0,y0,.045+.050*math.sin(x*D)]); q=c.ray_cast(Vector(o+d*2),Vector(-d)); P.append(np.array(q[0])+d*(.011+.016*abs(math.cos(x*D))**6))
    P=np.array(P); P[1:-1]=ni.gaussian_filter1d(P,1.,axis=0,mode='nearest')[1:-1]; K.tube(P,.021,'hoop',K.n(10,6),flat=.55,up=np.array([0,0,1.])); K.tube(P[int(len(P)*.24):int(len(P)*.76)]*[1,1,1],.024,'cup2',K.n(10,6),flat=.62,up=np.array([0,0,1.]))
    for s in (1,-1): q=T(s*(W+.012),y0,.045)@R('z',-s*82); K.lathe([(.001,-.020),(.072,-.020),(.086,.0),(.080,.026),(.052,.040),(.001,.042)],q,['cup2','cup2','cup','cup','cup'],20)
    [p.update(part='hat') for p in K.parts[L:]]
@merchant('village')
def mvillage(K):
    """the market: a cottage on the back, an apron"""
    K.ink('wall','#fff1d6','stone'); K.ink('roof','#d9563f','shell'); K.ink('roof2','#b9402f','shell'); K.ink('door','#4f86c4','wood'); K.ink('win','#ffd95c','light'); K.ink('beam','#9a6238','wood'); K.ink('vine','#6fb245','leaf'); K.ink('rose','#ff7fa8','petal'); K.ink('core','#f7c93b','petal'); m=T(0,.62,-.34)@R('x',-10)
    wavy(K,m,[lambda a:(.001+0*a,-.30+0*a),lambda a:(.34+0*a,-.30+0*a),lambda a:(.36+0*a,-.285+0*a),lambda a:(.44+0*a,-.12+0*a),lambda a:(.44+0*a,.10+0*a),lambda a:(.40+0*a,.24+0*a)],'wall',40); 
    n=6; rows=[(.52,.17),(.505,.23),(.40,.235),(.405,.33),(.30,.345),(.30,.45),(.19,.465),(.18,.57),(.07,.60),(.001,.70)]; K.lathe(rows,m,['roof2','roof']*4+['roof'],36,30); K.ball(m@T(0,.71,0),.045,'roof2',12); K.box(m@T(.27,.50,-.02),.11,.26,.11,'wall',.012); K.box(m@T(.27,.64,-.02),.135,.035,.135,'roof2',.01)
    for s in (1,-1):
        q=m@R('y',s*68)@T(0,.02,.435); ringof(K,q,.085,.016,'beam',24,7); K.ball(q@S(1,1,.15),.082,'win',18); K.box(q@T(0,0,.012),.012,.16,.012,'beam',.003); K.box(q@T(0,0,.012),.16,.012,.012,'beam',.003); K.box(q@T(0,-.105,.02),.19,.045,.05,'beam',.008); [K.flower(q@T(x,-.072,.05),.034,'rose',5,.4,k=(4,3)) for x in (-.06,0,.06)]
    packed(K)
    K.ink('hat','#f1cd7c','straw'); K.ink('band','#f4695c','cloth'); hat(K,'hat',.150,((0,1),(.80,.99),(.95,.95),(1,.80)),.105,.006,0,None,'band',(.014,.060),hem='band')
    bib(K,'#fff6e6','#4aa8ec')
@merchant('beach')
def mbeach(K):
    shell_plain(K,'#ffe3ea','#ff9fb8','#fff6ea')
    packed(K)
    K.ink('hat','#f7e2a8','straw'); K.ink('band','#2fb8c9','cloth'); K.ink('star','#ff8f6b','shell'); f=hat(K,'hat',.158,((0,1),(.35,.985),(.68,.91),(.88,.72),(1,.42)),.170,.050,0,None,'band',(.014,.054),hem='band'); star(f.M(30,.036,.030),K,.044,.021,.012,'star'); K.parts[-1]['part']='hat'
    garland(K,['#ff7fa8','#ffd95c'],'#5aa845')
@merchant('city')
def mcity(K):
    K.ink('tower','#3a4470','plastic'); K.ink('tower2','#2c3458','plastic'); K.ink('win','#ffd95c','light'); K.ink('neon','#ff6fd0','light'); K.ink('neon2','#5fe6ff','light'); K.ink('scarf','#5b4bb0','cloth'); m=T(0,.42,-.36)@R('x',-8); rn=np.random.default_rng(4)
    for x,z,w,h in ((-.24,.0,.24,.52),(.0,-.08,.28,.80),(.25,.0,.23,.62),(-.12,-.22,.24,.64),(.16,-.22,.22,.46)):
        K.box(m@T(x,h/2-.12,z),w,h,w*.92,'tower' if x else 'tower2',.03)
        for sd in range(4):
            q=m@T(x,0,z)@R('y',90*sd)
            for j in range(int(h/.095)): [K.box(q@T(dx,-.06+j*.092,w*(.46 if sd%2==0 else .5)+.003),.042,.050,.008,'win',.004) for dx in (-w*.24,w*.24) if rn.random()<.72]
    ringof(K,m@T(0,.76,-.08)@R('x',90),.10,.014,'neon',24,6); K.tube(ap(m,np.array([[0,.68,-.08],[0,.94,-.08]])),.010,'tower2',6); K.ball(m@T(0,.95,-.08),.024,'neon',8); digits(K,m@T(.25,.40,.112),.15,.012,'neon2')
    packed(K)
    K.ink('cup','#33d0c0','plastic'); K.ink('cup2','#1e8f86','plastic'); K.ink('hoop','#fff6ea','plastic'); phones(K)
@merchant('lodge')
def mlodge(K):
    K.ink('log','#b9713e','wood'); K.ink('log2','#94552a','wood'); K.ink('snow','#ffffff','petal'); K.ink('win','#ffd95c','light'); K.ink('kn','#4aa8ec','knit'); K.ink('kn2','#fff6ea','knit'); m=T(0,.60,-.36)@R('x',-8)
    for i in range(6): y=-.26+.092*i; [K.tube(ap(m,np.array([[-.40,y,z],[.40,y,z]])),.049,'log' if i%2 else 'log2',10) for z in (-.24,.20)]; [K.tube(ap(m,np.array([[x,y+.045,-.30],[x,y+.045,.26]])),.049,'log2' if i%2 else 'log',10) for x in (-.34,.34)]
    K.slab(np.array([[-.37,.0],[.37,.0],[0,.36]]),m@T(0,.27,-.02),.44,'log',.004); [K.box(m@T(s*.215,.455,-.02)@R('z',-s*44),.60,.075,.66,'snow',.035 if K.q else .012) for s in (1,-1)]; K.box(m@T(.20,.66,-.1),.12,.26,.12,'log2',.01); K.box(m@T(.20,.80,-.1),.15,.05,.15,'snow',.02)
    for s in (1,-1): q=m@T(s*.395,-.02,-.02)@R('y',s*90); K.box(q,.18,.17,.03,'win',.01); K.box(q@T(0,0,.018),.016,.19,.012,'log2',.003); K.box(q@T(0,0,.018),.20,.016,.012,'log2',.003); K.box(q@T(0,-.105,.03),.24,.04,.07,'snow',.015)
    packed(K)
    hat(K,'kn',.185,((0,1),(.30,1.0),(.60,.90),(.82,.68),(1,.34)),hem='kn2',stripe=lambda j,u:'kn'); f=Hd(K); a=np.linspace(0,360,K.n(64,30),endpoint=False); K.rows([(lambda u,y=y,o=o:f.on(u*360,o,y),'kn2') for y,o in ((-.012,.010),(-.014,.034),(.012,.044),(.046,.036),(.050,.018))],K.n(64,30)); L=[K.parts[-1]]; q=T(*f.p(0,0,.190)); K.ball(q@T(0,.030,0),.052,'kn2',14); L.append(K.parts[-1]); [p.update(part='hat') for p in L]; open_(K,L[:1],None)
    round_neck(K,['kn','kn','kn2'],.040,.0,9,dip=.034,flat=.62,lift=-.022); round_neck(K,['kn','kn','kn2'],.036,.012,9,dip=.060,flat=.62,lift=-.030,seed=2.); f=Bo(K); C=[f.on(-16,.020,y) for y in np.linspace(.150,-.01,K.n(8,5))]; K.tube(np.array(C),.046,'kn',K.n(10,6),flat=.36,up=np.array([0,0,1.]),stripe=lambda u:'kn2' if .62<u<.78 else 'kn')
@merchant('harvest')
def mharvest(K):
    """a pumpkin on the back, a straw hat with an ear of wheat"""
    K.ink('pum','#f58a2c','petal'); K.ink('pum2','#dd6f1c','petal'); K.ink('stem','#6d8f3a','wood'); K.ink('leaf','#6fb245','leaf'); K.ink('hat','#f3cf7a','straw'); K.ink('band','#c8452f','cloth'); K.ink('ear','#e8b13a','straw'); K.ink('sc','#d9483b','cloth'); K.ink('sc2','#fff3dc','cloth'); m=T(0,.60,-.34)@R('x',-14)
    n=10; b=lambda a:1-.085*(1-np.abs(np.cos(a*n/2)))**1.6; h=np.linspace(-90,90,K.n(16,9))*D; wavy(K,m,[(lambda a,t=t:((.02+.455*np.cos(t)**.8)*b(a)+0*a,.36*np.sin(t)-.075*np.cos(a*0)*(np.sin(t)>.86)*1.+0*a)) for t in h],lambda i,u:'pum2' if abs(math.cos(u*n*np.pi))<.30 else 'pum',80)
    K.tube(ap(m,spline(np.array([[0,.27,0],[.01,.38,0],[.06,.47,.02]]),K.n(9,5))),np.linspace(.050,.034,K.n(9,5)),'stem',K.n(8,6)); [K.blade(m@T(.02,.31,0)@R('y',a)@R('x',68),L,.075,'leaf',.05,.4,.4,.12,(8,6)) for a,L in ((70,.22),(-120,.19))]
    packed(K)
    f=hat(K,'hat',.160,((0,1),(.35,.985),(.70,.92),(.90,.72),(1,.42)),.150,.030,.020,None,'band',(.014,.052),hem='band'); w=f.M(-38,.030,.022,roll=-24); L=len(K.parts); K.tube(ap(w,np.array([[0,-.02,0],[0,.14,0]])),.006,'ear',5); [K.ball(w@T(s*.016,.08+.026*i,.004)@R('z',-s*24)@S(.6,1.3,.6),.020,'ear',8) for i in range(4) for s in (1,-1)]; [p.update(part='hat') for p in K.parts[L:]]
    kerchief(K,'sc','sc2')
@merchant('circuit')
def mcircuit(K):
    """a stack of tyres with the chequered flag, a cap back to front"""
    K.ink('tyre','#3b3f48','rubber'); K.ink('tyre2','#565c68','rubber'); K.ink('rim','#e9edf2','silver'); K.ink('red','#e2453c','plastic'); K.ink('white','#ffffff','cloth'); K.ink('black','#23262e','cloth'); K.ink('pole','#d9dee6','silver'); K.ink('cap','#2f7fe0','cloth'); K.ink('cap2','#ffd23e','cloth'); m=T(0,.42,-.38)@R('x',-10)
    for i,(dx,dz,a) in enumerate(((0,0,0),(.022,-.012,10),(-.018,.010,-14))):
        q=m@T(dx,-.02+.215*i,dz)@R('y',a); K.lathe([(.23,-.085),(.33,-.104),(.405,-.085),(.428,-.03),(.428,.03),(.405,.085),(.33,.104),(.23,.085),(.225,.0)],q,['tyre','tyre','tyre2','tyre','tyre2','tyre','tyre','rim'],34); K.lathe([(.001,-.05),(.225,-.05),(.226,.05),(.17,.05),(.15,.02),(.001,.02)],q,'rim' if i!=1 else 'red',24); [K.box(q@R('y',360*j/K.n(18,9))@T(0,0,.424),.030,.12,.020,'tyre2',.004) for j in range(K.n(18,9))]
    K.tube(ap(m,np.array([[.0,.50,-.05],[-.03,1.02,-.05]])),.012,'pole',6); K.ball(m@T(-.03,1.03,-.05),.020,'cap2',8); nx,ny=6,4; X,Y=np.meshgrid(np.linspace(0,.36,nx*2+1),np.linspace(0,.24,ny+1)); V=np.stack([X,Y,.030*np.sin(X*17)*np.minimum(1,X*6)],-1).reshape(-1,3); f=grid(ny+1,nx*2+1); ik=np.array(['black' if (i//(nx*2)+(i%(nx*2))//2)%2 else 'white' for i in range(len(f))],object); K.add(ap(m@T(-.028,.75,-.05)@R('z',3),V),f,ik,80); K.add(ap(m@T(-.028,.75,-.052)@R('z',3),V),f[:,::-1],ik,80)
    packed(K)
    f=hat(K,'cap',.150,((0,1),(.35,.985),(.65,.90),(.86,.68),(1,.36)),hem='cap2'); L=len(K.parts); K.rows([(lambda u,y=y,o=o:f.on(u*360,o,y),'cap2') for y,o in ((-.010,.008),(-.010,.022),(.022,.024),(.024,.012))],K.n(56,28)); open_(K,[K.parts[-1]],None); K.ball(T(*f.p(0,0,.156)),.016,'cap2',8)
    n=K.n(20,10); a=np.linspace(-52,52,n+1); P=[f.on(180+a,.018,-.004+0*a),f.on(180+a,.018+.105*np.cos(a*D*1.5).clip(0,1)**.7,-.020-.022*np.cos(a*D)),f.on(180+a,.018+.100*np.cos(a*D*1.5).clip(0,1)**.7,-.036-.022*np.cos(a*D)),f.on(180+a,.016,-.020+0*a)]; K.add(np.concatenate(P),grid(4,n+1),'cap2',60); digits(K,f.M(0,.070,.026,up=14),.052,.008,'white'); [p.update(part='hat') for p in K.parts[L:]]
    round_neck(K,['white','black'],.038,.0,14,dip=.052,flat=.55,lift=-.020)
@merchant('outback')
def moutback(K):
    """the red rock on the back, a wide hat"""
    K.ink('rock','#c9552f','stone'); K.ink('rock2','#e0734a','stone'); K.ink('rock3','#a8431f','stone'); K.ink('hat','#cfa56c','cloth'); K.ink('band','#6b4423','rubber'); K.ink('gum','#7fa35a','leaf'); K.ink('gum2','#ff8a8a','petal'); K.ink('st','#8a6a45','wood'); m=T(0,.52,-.35)@R('x',-10)
    fn=lambda p:melt(.05,ell(p,(0,.0,0),(.47,.36,.36)),ell(p,(-.20,.21,.0),(.22,.24,.25)),ell(p,(.16,.27,-.02),(.24,.28,.26)))+.016*np.sin(p[:,1]*38+2*np.sin(p[:,0]*6))+.010*np.sin(p[:,0]*22+p[:,2]*17)
    K.field(fn,(-.54,-.42,-.42),(.54,.62,.42),.024,lambda c:np.array(['rock','rock2','rock','rock3'],object)[((c[:,1]+.045*np.sin(c[:,0]*7))*11).astype(int)%4],m=m,ratio=(.5,1.,1.),soft=50)
    q=m@T(-.22,.42,.05); K.tube(ap(q,np.array([[0,-.02,0],[-.02,.12,.0],[.01,.22,.01]])),.012,'st',5); [K.blade(q@T(0,y,0)@R('z',a)@R('x',18),.15,.026,'gum',.03,.7,.2,.12,(6,4)) for y,a in ((.10,70),(.13,-64),(.17,48),(.19,-40),(.21,6))]; [K.ball(q@T(x,y,.02),.020,'gum2',7) for x,y in ((.03,.17),(-.03,.13))]
    packed(K)
    f=hat(K,'hat',.198,((0,1),(.45,.985),(.80,.93),(.95,.80),(1,.55)),.150,.0,.055,None,'band',(.014,.050),hem='band',dent=.030)
    K.ink('ker','#4f86c4','cloth'); K.ink('ker2','#fff3dc','cloth'); kerchief(K,'ker','ker2')
@merchant('camp')
def mcamp(K):
    """a small tent with a lantern"""
    K.ink('tent','#f7a531','cloth'); K.ink('tent2','#e0861c','cloth'); K.ink('in','#5a3a22','cloth'); K.ink('door','#fff1d2','cloth'); K.ink('pole','#8a5a34','wood'); K.ink('lamp','#ffe08a','light'); K.ink('iron','#4b515c','rubber'); K.ink('hat','#6f8f4e','cloth'); K.ink('hat2','#56733a','cloth'); K.ink('tree','#fff3dc','cloth'); m=T(0,.52,-.36)@R('x',-8)
    o=np.array([[-.52,-.26],[.52,-.26],[.045,.60],[-.045,.60]]); K.slab(o,m,.62,'tent',.02,back='tent2'); [K.box(m@T(s*.300,.165,0)@R('z',s*28.6),.032,1.02,.68,'tent2',.012) for s in (1,-1)]; [K.tube(ap(m,np.array([[s*.02,.52,z],[-s*.07,.72,z]])),.016,'pole',6) for s in (1,-1) for z in (.33,-.33)]
    for s in (1,-1): q=m@R('y',0 if s>0 else 180)@T(0,-.02,.314); K.slab(np.array([[-.24,-.235],[.24,-.235],[.0,.36]]),q@T(0,0,.004),.012,'door',.004); K.slab(np.array([[-.13,-.230],[.13,-.230],[.0,.22]]),q@T(0,0,.013),.012,'in',.004)
    q=m@T(.30,.60,.33); K.tube(ap(m,spline(np.array([[-.07,.72,.33],[.12,.76,.34],[.30,.70,.34]]),K.n(8,5))),.010,'iron',5); K.lathe([(.001,-.075),(.052,-.075),(.055,-.055),(.045,-.050),(.045,.030),(.056,.036),(.030,.075),(.001,.085)],q,['iron','iron','iron','lamp','iron','iron','iron'],14)
    packed(K)
    f=hat(K,'hat',.150,((0,1),(.40,.985),(.75,.92),(.93,.76),(1,.46)),.095,.045,0,'hat2',hem='hat2',thick=.008); t=f.M(0,.060,.022,up=12); L=len(K.parts); [K.slab(np.array([[-.036+.008*i,-.022],[.036-.008*i,-.022],[0,.026]]),t@T(0,-.012+.026*i,.004),.010,'tree',.002) for i in range(2)]; [p.update(part='hat') for p in K.parts[L:]]
    K.ink('ker','#d9483b','cloth'); kerchief(K,'ker')
@merchant('bridge')
def mbridge(K):
    """a lighthouse, a sailor's cap and collar"""
    K.ink('w','#fffaf0','stone'); K.ink('r','#e2453c','stone'); K.ink('roof','#c8392f','shell'); K.ink('lamp','#ffe08a','light'); K.ink('iron','#3d5fa8','rubber'); K.ink('door','#3d5fa8','wood'); K.ink('win','#7fc7ee','glass'); K.ink('rock','#a9a39a','stone'); K.ink('cap','#ffffff','cloth'); K.ink('nav','#2f4a86','cloth'); K.ink('gold','#e8b13a','gold'); m=T(0,.36,-.37)@R('x',-10)
    K.field(lambda p:melt(.04,ell(p,(0,0,0),(.42,.22,.30)),ell(p,(.22,.02,.05),(.22,.18,.22)),ell(p,(-.24,.0,.0),(.22,.17,.24))),(-.50,-.26,-.36),(.48,.26,.36),.034,'rock',m=m,ratio=(.5,1.,1.),soft=40)
    H_=[(.265,.10),(.245,.28),(.225,.46),(.205,.64),(.185,.80)]; K.lathe(H_,m,['r','w','r','w'],32); K.lathe([(.185,.80),(.245,.805),(.250,.835),(.155,.838)],m,'iron',28); ringof(K,m@T(0,.900,0)@R('x',90),.235,.009,'iron',28,5); [K.tube(ap(m@R('y',a),np.array([[0,.83,.235],[0,.90,.235]])),.008,'iron',4) for a in range(0,360,45)]; K.lathe([(.120,.838),(.120,.985)],m,'lamp',20); [K.tube(ap(m@R('y',a),np.array([[0,.838,.124],[0,.985,.124]])),.009,'iron',4) for a in range(30,390,60)]; K.lathe([(.165,.980),(.150,1.01),(.07,1.09),(.001,1.12)],m,'roof',24); K.ball(m@T(0,1.13,0),.024,'gold',8)
    for a,y in ((60,.40),(-70,.55),(150,.52)): q=m@R('y',a)@T(0,y,.225); K.box(q,.070,.095,.03,'win',.012)
    packed(K)
    f=hat(K,'cap',.112,((0,1),(.22,1.0),(.42,1.13),(.72,1.12),(.92,.86),(1,.55)),band='nav',bh=(-.012,.030),hem='nav'); K.ball(T(*f.p(0,0,.122)),.024,'nav',10); K.parts[-1]['part']='hat'
    K.ink('knot','#e2453c','cloth'); collar_(K,'nav','cap','knot')
@merchant('study')
def mstudy(K):
    """an old cabinet of small drawers with a lamp on it, a detective's cap and a magnifying glass"""
    K.ink('wood','#7a4a2c','wood'); K.ink('wood2','#96603a','wood'); K.ink('card','#f4e6c4','paper'); gold(K); K.ink('lamp','#2f8f6a','glass'); K.ink('glow','#ffe9a6','light'); K.ink('cap','#b58a5a','cloth'); K.ink('cap2','#8f6a40','cloth'); K.ink('bow','#8e2430','cloth'); K.ink('bow2','#6d1a24','cloth'); K.ink('lens','#cfeefa','glass'); K.ink('paper','#fff6e0','paper'); m=T(0,.58,-.37)@R('x',-10)
    K.box(m,.86,.74,.42,'wood',.02); K.box(m@T(0,.395,0),.94,.06,.50,'wood2',.018); K.box(m@T(0,-.385,0),.92,.07,.48,'wood2',.018)
    for sd,w in ((0,.86),(180,.86)):
        for i in range(4):
            for j in range(3): q=m@R('y',sd)@T(-w*.375+w*.25*i,-.235+.235*j,.212); K.box(q,.185,.195,.022,'wood2',.010); K.box(q@T(0,.040,.014),.085,.042,.008,'card',.003); K.ball(q@T(0,-.035,.020),.016,'gold',7)
    for sd in (90,-90):
        for i in range(2):
            for j in range(3): q=m@R('y',sd)@T(-.10+.20*i,-.235+.235*j,.432); K.box(q,.175,.195,.022,'wood2',.010); K.box(q@T(0,.040,.014),.080,.042,.008,'card',.003); K.ball(q@T(0,-.035,.020),.016,'gold',7)
    q=m@T(-.24,.425,.02); K.lathe([(.001,.0),(.075,.0),(.075,.018),(.018,.030),(.014,.17),(.001,.17)],q,'gold',16); K.tube(ap(q,np.array([[-.105,.200,0],[.105,.200,0]])),.062,'lamp',K.n(14,8)); K.ball(q@T(0,.170,.0)@S(1.5,.5,.8),.050,'glow',10)
    [K.box(m@T(.20+.01*i,.440+.035*i,.02)@R('y',12*i-10),.28,.033,.20,['bow','paper','cap2'][i],.006) for i in range(3)]
    packed(K)
    f=hat(K,'cap',.155,((0,1),(.35,.985),(.68,.90),(.88,.68),(1,.36)),band='cap2',bh=(.0,.024),hem='cap2'); L=len(K.parts)
    for c,g in ((0,1.),(180,1.)): n=K.n(18,10); a=np.linspace(-58,58,n+1); w=.095*np.cos(a*D*1.45).clip(0,1)**.7; P=[f.on(c+a,.016,.004+0*a),f.on(c+a,.018+w,-.030*np.cos(a*D)),f.on(c+a,.018+w*.98,-.014-.030*np.cos(a*D)),f.on(c+a,.014,-.012+0*a)]; K.add(np.concatenate(P),grid(4,n+1),'cap2',60)
    [K.tube(np.array([f.p(q,max(float(f.r(q,min(y,.115)))+.012 if y<.115 else 0,float(f.r(q,0)+.018)*math.sqrt(max(0,1-(y/.160)**2.6))),y) for y in np.linspace(.02,.158,K.n(8,5))]),.0042,'cap2',5) for q in (0,45,135,180,225,315)]; K.ball(T(*f.p(0,0,.160)),.020,'cap2',9); [K.blade(T(*f.p(0,0,.166))@R('y',90)@R('z',s*78),.075,.026,'cap2',.0,.1,.3,.22,(6,5)) for s in (1,-1)]; [p.update(part='hat') for p in K.parts[L:]]
    bow(K,'bow','bow2')
@merchant('train')
def mtrain(K):
    """a wine red carriage with its lights on, a conductor's cap and whistle"""
    K.ink('car','#8e2433','plastic'); K.ink('car2','#6d1a27','plastic'); K.ink('roof','#e9dcc3','plastic'); gold(K); K.ink('win','#ffd95c','light'); K.ink('wheel','#3b3f48','rubber'); K.ink('hub','#c9d0d8','silver'); K.ink('fun','#3b3f48','plastic'); K.ink('puff','#ffffff','petal'); K.ink('cap','#2f4a86','cloth'); K.ink('peak','#23262e','plastic'); m=T(0,.58,-.38)@R('x',-10)
    K.box(m,.98,.52,.46,'car',.05); K.box(m@T(0,-.215,0),1.02,.075,.49,'car2',.02); K.box(m@T(0,-.120,0),.99,.022,.475,'gold',.006); K.box(m@T(0,.20,0),.99,.018,.475,'gold',.006); a=np.linspace(0,np.pi,K.n(16,9)); K.slab(np.c_[np.cos(a)*.27,np.sin(a)*.17],m@T(0,.245,0)@R('y',90),1.06,'roof',.02)
    for sd in (0,180): [(K.box(m@R('y',sd)@T(-.32+.215*i,.045,.232),.155,.215,.020,'win',.020),K.box(m@R('y',sd)@T(-.32+.215*i,.045,.246),.012,.215,.010,'car2',.002)) for i in range(4)]
    for sd in (90,-90): K.box(m@R('y',sd)@T(0,-.02,.492),.17,.36,.018,'car2',.012); K.box(m@R('y',sd)@T(0,.06,.503),.11,.13,.012,'win',.012); K.ball(m@R('y',sd)@T(.05,-.06,.508),.014,'gold',7)
    for x in (-.32,-.12,.12,.32): [K.lathe([(.001,-.03),(.082,-.03),(.090,.0),(.082,.03),(.036,.034),(.030,.046),(.001,.046)],m@T(x,-.29,s*.215)@R('x',90*s),['wheel']*4+['hub']*2,16) for s in (1,-1)]
    K.lathe([(.050,.0),(.046,.12),(.075,.135),(.078,.17),(.001,.17)],m@T(.32,.38,0),'fun',16); [K.ball(m@T(.32+x,.59+y,z),r,'puff',12) for x,y,z,r in ((0,.03,0,.070),(-.07,.12,.02,.090),(.03,.20,-.02,.075))]
    packed(K)
    f=hat(K,'cap',.120,((0,1),(.30,1.0),(.46,1.12),(.74,1.14),(.92,.92),(1,.60)),band='gold',bh=(.000,.034),hem='gold'); L=len(K.parts); n=K.n(18,10); a=np.linspace(-56,56,n+1); w=.080*np.cos(a*D*1.5).clip(0,1)**.7; P=[f.on(a,.020,.004+0*a),f.on(a,.022+w*1.15,-.026*np.cos(a*D)),f.on(a,.022+w*1.12,-.038*np.cos(a*D)),f.on(a,.016,-.012+0*a)]; K.add(np.concatenate(P),grid(4,n+1),'peak',60); star(f.M(0,.074,.040,up=-6),K,.030,.014,.010,'gold'); [p.update(part='hat') for p in K.parts[L:]]
    g=Bo(K); n=Ne(K); C=(laid(K,[n.on(a,.014,.03) for a in (-150,-110,-70,-45)]+[g.on(a,.014,y) for a,y in ((-20,.150),(0,.080),(20,.150))]+[n.on(a,.014,.03) for a in (45,70,110,150)],.006,64)); K.tube(C,.0085,'gold',6); low=C[C[:,1].argmin()]; w=g.M(0,low[1]-.45-.030,.026); K.lathe([(.001,-.024),(.030,-.024),(.030,.024),(.001,.024)],w@R('z',90),'gold',14); K.box(w@T(.0,.022,.030),.034,.018,.050,'gold',.005)
@merchant('blossom')
def mblossom(K):
    """a small hill with a tree in flower, a crown of blossoms"""
    K.ink('hill','#8fc768','leaf'); K.ink('hill2','#7ab552','leaf'); K.ink('bark','#8a5a44','wood'); K.ink('pk','#ffb7cf','petal'); K.ink('pk2','#ffd3e1','petal'); K.ink('pk3','#ff9dbd','petal'); K.ink('core','#ffd95c','petal'); K.ink('stone','#e6dccb','stone'); m=T(0,.46,-.36)@R('x',-10)
    K.field(lambda p:ell(p,(0,0,0),(.48,.30,.36))+.008*np.sin(p[:,0]*18)*np.sin(p[:,2]*16),(-.54,-.34,-.42),(.54,.34,.42),.036,'hill',m=m,ratio=(.5,1.,1.)); [K.ball(m@T(x,y,z)@S(1.4,.5,1),.05,'stone',9) for x,y,z in ((.10,.27,.12),(.17,.235,.19),(.22,.18,.25))]
    P=spline(np.array([[-.04,.24,0],[-.08,.42,.0],[-.01,.56,.02],[.05,.70,0]]),K.n(12,7)); K.tube(ap(m,P),np.linspace(.060,.034,len(P)),'bark',K.n(9,6)); K.tube(ap(m,np.array([[-.05,.48,0],[-.17,.62,.02],[-.24,.68,.0]])),.026,'bark',6)
    [K.field(lambda p,r=r:np.linalg.norm(p,axis=1)-r-.012*np.sin(p[:,0]*42)*np.sin(p[:,1]*40)*np.sin(p[:,2]*41+1),(-r*1.2,)*3,(r*1.2,)*3,.030 if K.q else .040,i,m=m@T(x,y,z),ratio=(.5,1.,1.)) for x,y,z,r,i in ((.08,.80,.0,.205,'pk'),(-.22,.74,.02,.155,'pk2'),(.25,.68,.03,.140,'pk3'),(-.02,.93,-.02,.130,'pk2'))]; rn=np.random.default_rng(5)
    L=K.parts[-4:]; own=BVHTree.FromPolygons(np.concatenate([p['V'] for p in L]).tolist(),np.concatenate([p['F']+o for p,o in zip(L,np.r_[0,np.cumsum([len(p['V']) for p in L])])]).tolist()); c=ap(m,np.array([[.02,.80,0]]))[0]
    for i in range(K.n(20,9)):      # each on the very skin of the blossom cloud, flat to it
        a,e=(i*137.5)*D,rn.uniform(-25,65)*D; d=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]); h=own.ray_cast(Vector(c+d*1.2),Vector(-d))
        if h[0] is None: continue
        z=nrm(np.array(h[1])*.5+d); x=nrm(np.cross([0,1,.1],z)); q=np.eye(4); q[:3,:3]=np.stack([x,np.cross(z,x),z],1); q[:3,3]=np.array(h[0])+z*.010; K.flower(q@R('z',i*47),.050,['pk2','pk3','pk'][i%3],5,.42,k=(4,3))
    packed(K)
    f=Hd(K); L=len(K.parts); y=lambda a:.050+.020*np.cos(np.asarray(a)*D); c=np.linspace(0,360,K.n(72,36),endpoint=False); P=f.p(c,f.r(c,y(c)),y(c))
    for k in range(3): P=np.array([(lambda h:np.array(h[0])+np.array(h[1])*.007)(K.b.head.find_nearest(Vector(p))) for p in P]); P=ni.gaussian_filter1d(P,1.,axis=0,mode='wrap') if k<2 else P
    K.tube(P,.013,'hill2',6,closed=True); up=np.array([0,1,-.2])
    def on_(x): g=(x%360)/360*len(P); i=int(g)%len(P); o=np.array(K.b.head.find_nearest(Vector(P[i]))[1]); z=nrm(o+[0,.25,0]); r=nrm(np.cross(up,z)); m=np.eye(4); m[:3,:3]=np.stack([r,np.cross(z,r),z],1); m[:3,3]=P[i]+o*.008; return m
    n=K.n(18,14); [K.flower(on_(360*i/n)@R('z',i*31),(.062 if i%2 else .050) if abs((360*i/n+180)%360-180)<100 else .046,['pk','pk2','pk3'][i%3],5,.42,k=(5,4)) for i in range(n)]; [K.blade(on_(x)@R('z',90*s),.060,.018,'hill2',.012,.6,.3,.16,(5,4)) for x,s in ((-96,1),(96,-1),(-48,1),(48,-1),(150,1),(-150,-1))]; [p.update(part='hat') for p in K.parts[L:]]
    garland(K,['#ffb7cf','#ffd3e1','#ff9dbd'],'#7ab552')
@merchant('library')
def mlibrary(K):
    """a pile of old books, round glasses, a bow"""
    C=[('#b8323c','#8e2430'),('#2f6f8f','#245872'),('#e0a93a','#b98422'),('#5b4bb0','#463a8c'),('#3f8f5f','#2f6f48')]; [K.ink(f'c{i}',a,'plastic') for i,(a,b) in enumerate(C)]; [K.ink(f'd{i}',b,'plastic') for i,(a,b) in enumerate(C)]; K.ink('page','#fff3d8','paper'); K.ink('line','#e0cfa6','paper'); gold(K); K.ink('rib','#f4695c','cloth'); m=T(0,.26,-.40)@R('x',-10); y=0
    for i,(w,h,d,a,dx) in enumerate(((1.00,.190,.60,4,0),(.90,.155,.56,-9,.03),(.96,.205,.58,7,-.03),(.76,.150,.50,-14,.04),(.62,.130,.44,12,-.02))):
        y+=h/2; q=m@T(dx,y,0)@R('y',a); K.box(q@T(.018,0,.010),w-.05,h-.045,d-.045,'page',.012); [K.box(q@T(0,s*(h/2-.013),0),w,.026,d,f'c{i}',.010) for s in (1,-1)]; K.box(q@T(-w/2+.012,0,0),.036,h,d,f'c{i}',.014); [K.box(q@T(-w/2-.008,0,z),.012,h*.98,.022,'gold',.003) for z in (-d*.30,d*.30)]
        if K.q: [K.box(q@T(.018,(j-.5)*h*.20,.010),w-.044,.0035,d-.038,'line',.001) for j in range(-1,3)]
        y+=h/2
    K.slab(np.array([[-.025,0],[.025,0],[.025,-.20],[0,-.17],[-.025,-.20]]),m@T(.18,.52,.305)@R('x',-4),.010,'rib',.003)
    packed(K)
    L=len(K.parts); e=K.b.info['face']['eye']; Z=float(max(K.b.head.ray_cast(Vector((s*e['x']*k,e['y'],2)),Vector((0,0,-1)))[0].z for s in (1,-1) for k in (.9,1.,1.1)))+.020
    for s in (1,-1):
        q=T(s*e['x'],e['y']-.004,Z-.028)@R('y',s*20); ringof(K,q@T(0,0,.018),.092,.0100,'gold',34,8); er=K.b.rest['ear'+('L' if s>0 else 'R')]; A=ap(q,np.array([[s*.090,.020,.014]]))[0]; n_=K.n(18,11); W=mix(A,np.array([er[0]+s*.040,er[1]+.012,er[2]-.004]),np.linspace(0,1,n_)[:,None])
        for r_ in range(70):      # the straightest way along the head from the frame to the root of the ear, where it goes in
            W[1:-1]=(W[:-2]+W[2:])/2
            for i in range(1,n_): k=K.b.head.find_nearest(Vector(W[i])); W[i]=np.array(k[0])+np.array(k[1])*(.0075 if i<n_-1 else -.004)
        K.tube(W,.0070,'gold',6)
    K.tube(np.array([[-(e['x']-.088),e['y']+.012,Z+.014],[0,e['y']+.030,Z+.034],[e['x']-.088,e['y']+.012,Z+.014]]),.0085,'gold',6); [p.update(part='hat') for p in K.parts[L:]]
    K.ink('bow','#2f6f8f','cloth'); K.ink('bow2','#245872','cloth'); bow(K,'bow','bow2')
@merchant('guide')
def mguide(K):
    """the one in the village who asks which verses the world should give: a cape and a cap in blue and gold, a big open book in both paws. No shop, so nobody takes it for a merchant"""
    K.ink('cape','#2f5fb0','cloth'); K.ink('cape2','#24498c','cloth'); K.ink('hem','#f0c04a','gold'); K.ink('cap','#2f5fb0','cloth'); K.ink('fea','#fff3dc','petal'); K.ink('cov','#b3303c','plastic'); K.ink('page','#fff6e0','paper'); K.ink('line','#d9c194','paper'); K.ink('head','#c8923a','paper'); K.ink('rib','#4aa8ec','cloth'); gold(K); b=K.b; f=Bo(K); n=Ne(K); skin=trunk(b)
    # the cape: from the roll at the neck down the back, in soft folds, free of arms and tail
    nx,ny=K.n(34,18),K.n(16,9); V=[]
    for i in range(ny+1):
        t=i/ny
        for j in range(nx+1):
            u=j/nx*2-1; a=180+u*mix(74,66,t); y=mix(.262,-.200+.060*math.cos(u*math.pi*.5)**2,t); q=f.on(a,0,y); h=skin.find_nearest(Vector(q)); o=np.array(h[1]); q=np.array(h[0]); wv=(.5+.5*math.cos(u*5.5*math.pi+.6*t)); V.append(q+nrm(o+[0,.0,-.4])*(.012+.050*sm(.05,1,t)+.026*wv*sm(.12,.8,t)))
    V=np.array(V).reshape(ny+1,nx+1,3); V=ni.gaussian_filter(V,(1.2,1.6,0),mode='nearest'); g=grid(ny+1,nx+1); K.add(V.reshape(-1,3),g,'cape',80,flip=True); K.add((V-(V-[0,.45,0])*[.022,0,.022]).reshape(-1,3),g[:,::-1],'cape2',80,flip=True)
    ed=np.concatenate([V[:,0],V[-1,1:],V[::-1,-1][1:]]); K.tube(ed,.0080,'hem',6); round_neck(K,['cape'],.026,.0,dip=.036,fold=.14,lift=-.008)
    q=f.M(0,.163,.034); K.lathe([(.001,-.010),(.034,-.010),(.038,.0),(.030,.010),(.001,.012)],q@R('x',90),'gold',18); star(q@T(0,0,.012),K,.022,.010,.007,'fea')
    # the cap, with a feather
    f=hat(K,'cap',.135,((0,1),(.25,1.04),(.50,1.12),(.78,1.02),(.93,.74),(1,.42)),band='hem',bh=(.0,.030),hem='hem'); L=len(K.parts); w=f.M(-52,.022,.030,roll=-30,up=-14); K.blade(w,.235,.050,'fea',.012,.25,.35,.18,(10,6)); K.tube(ap(w,np.array([[0,-.01,.006],[0,.10,.012],[0,.19,.020]])),.0040,'hem',5); [p.update(part='hat') for p in K.parts[L:]]
    # the book: open towards whoever comes, its pages like two soft waves
    L=len(K.parts); m=BOOK@S(1); w,h=.235,.300
    for s in (1,-1): K.box(m@R('y',-s*9)@T(s*w/2,0,-.012),w,h+.030,.014,'cov',.006); [K.box(m@R('y',-s*9)@T(s*(w-.012),y,-.012),.034,.034,.020,'gold',.006) for y in (h/2,-h/2)]
    K.tube(ap(m,np.array([[0,-h/2-.012,-.016],[0,h/2+.012,-.016]])),.013,'cov',8); k=K.n(12,7)
    for s in (1,-1):
        pr=lambda u:.004+.034*math.sin(min(1,u*1.9)*math.pi/2)*(1-.62*u)+math.tan(9*D)*w*u; U=np.linspace(0,1,k+1); top=[[[s*(.002+(w-.016)*u),y,pr(u)] for u in U] for y in (h/2,-h/2)]; bot=[[[s*(.002+(w-.016)*u),y,-.004+math.tan(9*D)*w*u] for u in U] for y in (h/2,-h/2)]; P=np.array(top+bot[::-1]).reshape(-1,3); F=np.r_[grid(4,k+1),]; F=np.r_[F,[[3*(k+1)+i,3*(k+1)+i+1,i+1,i] for i in range(k)],[[k,(k+1)+k,2*(k+1)+k,3*(k+1)+k]]]; K.add(ap(m,P),F if s<0 else F[:,::-1],'page',50)
        for i in range(9):
            y=h/2-.040-.027*i
            if i==0 and s<0: K.tube(ap(m,np.array([[s*(w*.5+.045*v),y,pr(.5-.045*v*s/w)+.0015] for v in (-1,0,1)])),.0050,'head',5,flat=.4); continue
            e_=.86 if i%4!=3 else .60; q=[(.14 if s>0 else 1-.0-e_)+(e_-.14)*v if s>0 else .14+(e_-.14)*(1-v) for v in np.linspace(0,1,7)]; K.tube(ap(m,np.array([[s*w*u,y,pr(u)+.0008] for u in q])),.0028,'line',4,flat=.4)
    K.slab(np.array([[-.010,0],[.010,0],[.010,-.075],[0,-.062],[-.010,-.075]]),m@T(.014,-h/2+.012,.014)@R('x',10),.004,'rib',.001); [p.update(part='pack') for p in K.parts[L:]]
@merchant('mark')
def mmark(K):
    """the golden mark over somebody who has something to say; it goes once they have been spoken to"""
    K.ink('gold','#ffc83a','gold'); K.ink('rim','#fff4d6','petal'); prof=[(.001,.0),(.030,.004),(.046,.030),(.064,.120),(.070,.170),(.060,.205),(.034,.224),(.001,.228)]; K.lathe(prof,T(0,.120,0),'gold',24); K.ball(T(0,.048,0),.046,'gold',18)
BOOK=T(0,.440,.408)@R('x',-34)
@merchant('dove')
def mdove(K):
    """the Mountain's own: a white dove with a small satchel and a twig of olive. "For a bird ... the strap should be quite tight" (the owner, 29 Dec 2026): it lies on the feathers
    all the way round, from one shoulder under the other wing; only the satchel hangs"""
    K.ink('bag','#c98a4e','plastic'); K.ink('flap','#b67539','plastic'); K.ink('edge','#f6d9a8','straw'); K.ink('strap','#8f5426','cloth'); K.ink('leaf','#8fae45','leaf'); K.ink('leaf2','#a9c25e','leaf'); K.ink('wood2','#8a5a34','wood'); gold(K); b=K.b; skin=trunk(b); n=K.n(90,44); a=np.linspace(0,2*np.pi,n,endpoint=False); lo=math.radians(-62)
    P=np.array([[math.sin(x)*.22,.560-.185*math.cos(x-lo),math.cos(x)*.22+.02] for x in a])
    near=lambda p,o:(lambda h:np.array(h[0])+np.array(h[1])*o)(skin.find_nearest(Vector(p)))
    for k in range(6): P=np.array([near(p,.004) for p in P]); P=ni.gaussian_filter1d(P,1.4,axis=0,mode='wrap')
    t=nrm(np.roll(P,-1,0)-np.roll(P,1,0)); o=np.array([np.array(skin.find_nearest(Vector(p))[1]) for p in P]); o=nrm(ni.gaussian_filter1d(o,1.,axis=0,mode='wrap')); s_=nrm(np.cross(t,o)); m=K.n(4,2); v=np.linspace(-1,1,m+1); V=[]
    for i in range(n): c=[P[i]+s_[i]*.017*x for x in v]; V+=[near(q,.0115) for q in c]+[near(q,-.006) for q in c[::-1]]
    k=2*(m+1); K.add(np.array(V),grid(n+1,k,True)%(n*k),'strap',60); K.parts[-1]['part']='strap'
    q=np.array([near([math.sin(lo)*.22,.560-.185-.055,math.cos(lo)*.22+.02],.0)]); h=skin.find_nearest(Vector(q[0])); z=np.array(h[1]); z=nrm(np.array([z[0],0,z[2]])); r=nrm(np.cross([0,1,0],z)); M=np.eye(4); M[:3,:3]=np.stack([r,[0,1,0],z],1); M[:3,3]=np.array(h[0])+z*.032; L=len(K.parts); bag(K,M,.165,.135,.055,'bag','flap','edge'); [p.update(part='pack') for p in K.parts[L:]]
    i=int(((math.radians(18))/(2*np.pi))*n); w=np.eye(4); w[:3,:3]=np.stack([s_[i],t[i],np.cross(s_[i],t[i])],1); w[:3,3]=near(P[i],.0125); K.slab(np.array([[-.024,-.018],[.024,-.018],[.024,.018],[-.024,.018]]),w if (w[:3,2]@o[i])>0 else w@R('y',180),.008,'gold',.004); K.parts[-1]['part']='strap'
    L=len(K.parts); g=b.g; J=g['P'][(b.whead>.5)]; tip=J[J[:,2].argmax()]; q=T(tip[0],tip[1]+.004,tip[2]-.026); B=spline(np.array([[-.040,.006,.0],[.0,.0,.004],[.060,-.006,.016],[.115,-.030,.020],[.155,-.066,.012]]),K.n(16,9)); K.tube(ap(q,B),np.linspace(.0062,.0036,len(B)),'wood2',5); at=lambda u:np.array([np.interp(u,np.linspace(0,1,len(B)),B[:,i]) for i in range(3)]); [K.blade(q@T(*at(u))@R('z',-90-u*32+s*48)@R('x',-16),.062-.012*u,.016,'leaf' if s>0 else 'leaf2',.006,.6,.2,.16,(6,4)) for u in (.36,.55,.74,.92) for s in (1,-1)]; K.blade(q@T(*B[-1])@R('z',-128),.050,.015,'leaf',.006,.6,.2,.16,(6,4)); K.ball(q@T(*(at(.62)+[.004,-.024,.012])),.011,'leaf',8); [p.update(part='hat') for p in K.parts[L:]]

def out(folder,names,light=True):
    """the files of the game (characters3d/merchants/): thirteen shops with the clothes that belong to them, the dove; each in full and light (-lite)"""
    from out import write; B={}; import traceback
    for q,end in ((1,""),(0,"-lite"))[:2 if light else 1]:
        for n,f in M_.items():
            if names and n not in names: continue
            try:
                h=n not in HATLESS; kind='lite' if end else 'full'
                if n=='mark': b=Body('koda'); b.whole=BVHTree.FromPolygons([(0,9,0),(0,9,.1),(.1,9,0)],[(0,1,2)]); K=Kit(b,q); K.bone='root'; f(K); [p.pop('part',0) for p in K.parts]; write(K,f'{folder}/mark{end}'); continue
                if n=='guide': b=quokka_body(kind,1); K=Kit(b,q); K.bone='skin'; K.name=n; f(K); bind(K); write(K,f'{folder}/guide{end}',dict(coat=(1.10,1.02,.92),ears=[EARS['turn'],EARS['out'],EARS['down']])); continue
                if n=='dove': b=Body('dove',kind); b.hat=0; K=Kit(b,q); K.bone='skin'; K.name=n; f(K); bind(K); write(K,f'{folder}/dove{end}',dict(coat=(1.,1.,1.),ears=0)); continue
                b=B.setdefault((kind,h),None) or B.update({(kind,h):quokka_body(kind,h)}) or B[kind,h]; K=Kit(b,q); K.bone='skin'; K.name=n; f(K); print(n,'back %.3f'%shop(K)); straps(K,out=.020 if n=='bridge' else .008 if n=='village' else 0.); bind(K); write(K,f'{folder}/{n}{end}',dict(coat=COAT[n],ears=[EARS['turn'],EARS['out'],EARS['down']] if h else 0))
            except Exception: print('FAILED',n); traceback.print_exc(limit=-3)
if __name__=="__main__": out(sys.argv[1],[x for x in sys.argv[2:] if x!='full'],sys.argv[-1]!="full")
