"""pieces_glory.py : the twelve golden accessories of Stamp's hall, one for each blessing of Revelation 2 and 3 (the owner, 28 Dec 2026:
"make an accessory representing each one. But those accessories have to be gold"). Never sold, given for all 13 pages. Their gold is a
stuff of its own ('glory', characters3d-wear.js). Each fits all ten characters, like the pieces of the world (pieces_world.py)."""
from pieces_world import *
from pieces_world import linen as _linen
def shine(K): K.ink('g','#f7b52c','glory'); K.ink('g2','#d98a1a','glory'); K.ink('lt','#ffdc7c','glory')
def bough(K,m,L,w,n=3,ink='g'):      # a leaf
    K.blade(m,L,w,ink,.02,.45,.30,.14,(9,6)); K.tube(ap(m,np.array([[0,.01,.010],[0,L*.5,.012],[0,L*.82,.022]])),.0045,'g2',4)
@world('treefruit','ear')      # 1  2:7
def treefruit(K):
    shine(K); m=temple(K,-.016,-10)@S(1.24); P=spline(np.array([[-.05,-.13,.0],[-.012,-.04,.02],[.0,.06,.025],[.035,.17,.02]]),K.n(16,8)); K.tube(ap(m,P),np.linspace(.017,.010,len(P)),'g2',K.n(8,5))
    for x,y,r,L in ((-.03,-.06,68,.125),(.0,-.01,-70,.13),(.005,.075,58,.135),(.02,.11,-48,.13),(.035,.165,4,.14)): bough(K,m@T(x,y,.025)@R('z',r)@R('x',14),L,.042)
    for x,y,r in ((-.060,.020,.050),(.065,-.045,.054),(.080,.075,.046)):
        K.tube(ap(m,np.array([[.0,y+.045,.030],[x*.7,y+.045,.055],[x,y+.02,.062]])),.006,'g2',5); K.lathe([(.001,-1.),(.45,-.93),(.80,-.62),(.97,-.12),(.92,.38),(.62,.74),(.22,.80),(.001,.70)],m@T(x,y-.030,.070)@S(r),'lt',18); star(m@T(x,y+.012,.074)@R('x',-90),K,.022,.009,.006,'g',5)
@world('lifecrown','head')      # 2  2:10  a crown that grows
def lifecrown(K):
    """the owner: "make it more fuller. It looks quite thin and flimsy": a heavy band, and a wall of leaves that leaves no gap"""
    shine(K); m=top(K,.035); K.lathe([(.205,-.012),(.262,-.012),(.274,.002),(.274,.018),(.262,.026),(.262,.082),(.274,.090),(.274,.106),(.262,.118),(.225,.118),(.205,.100),(.205,-.012)],m,['g','g2','g2','g2','g','g2','g2','g2','g','g','g'],60)
    for i in range(24): K.ball(m@R('y',15*i)@T(0,.054,.262)@S(1,1.15,.7),.0215 if i%3==0 else .0135,'lt',10)
    for i in range(8):      # behind, broad leaves whose edges meet
        q=m@R('y',45*i+22.5)@T(0,.090,.226)@R('x',6); K.blade(q,.235,.098,'g2',.02,.30,.10,.22,(9,7)); K.ball(q@T(0,.243,.012),.021,'lt',12)
    for i in range(8):      # before them, the tall ones, each with two at its foot
        q=m@R('y',45*i)@T(0,.090,.246)@R('x',9); big=i%2==0; L=.330 if big else .275; K.blade(q,L,.086 if big else .076,'g',.03,.40,.16,.30,(11,7)); K.tube(ap(q,np.array([[0,.02,.024],[0,L*.45,.038],[0,L*.86,.038]])),.0085,'lt',5); [K.tube(ap(q,np.array([[0,L*u_,.034],[s_*.030,L*u_+.034,.030],[s_*.048,L*u_+.050,.026]])),.0055,'g2',4) for s_ in (1,-1) for u_ in (.22,.42)] if K.q else None
        K.ball(q@T(0,L+.012,.026),.032 if big else .026,'lt',14); K.ball(q@T(0,L-.018,.024)@S(1,.5,1),.028,'g2',10)
        [K.blade(q@T(s_*.022,.004,.022)@R('z',-s_*46),.130,.042,'g',.02,.4,.2,.26,(7,5)) for s_ in (1,-1)]; K.ball(q@T(0,.018,.034),.026,'lt',12)
@world('lifeshield','body')      # 3  2:11  as grand as the throne, and on it the owner's sign: "with an X and a 2 ... not hurt at all by the second death"
def lifeshield(K):
    from scipy.optimize import linprog
    b=K.b; shine(K); K.ink('g3','#7a3c06','glory'); k=dict(sunny=.64,finn=.80,roo=.86,wally=.86,kiki=.92,maggie=.92,lumi=.98).get(b.n,1.02); yc=MID[b.n]+dict(roo=.12,wally=.12,paddy=.16,sunny=.08).get(b.n,.10); W_,H_=.455,.62
    t=np.linspace(0,1,K.n(30,14)); side_=np.r_[np.c_[W_*np.ones(3),np.linspace(.40,.06,3)],np.c_[W_*np.cos(t[1:]*np.pi/2)**.72,.06-.66*np.sin(t[1:]*np.pi/2)]]; topc=np.array([[0,.50],[.10,.485],[.20,.455],[.33,.445]]); o=np.r_[topc,side_[:-1],[[0,-.60]],(side_[:-1]*[-1,1])[::-1],(topc[1:]*[-1,1])[::-1]]
    if not hasattr(b,'allT'): b.allT=BVHTree.FromPolygons(b.P.tolist(),b.F.tolist())
    c=[];A=[]      # it stands behind back, head and tail, and leans as they need
    for y in np.linspace(-.60,.60,25):
        w=W_*(1 if y>.06 else max(.05,math.cos(math.asin(min(1,(.06-y)/.66))))**.72)
        for x in np.linspace(-w,w,9):
            h=b.allT.ray_cast(Vector((x*k,yc+y*k,-4)),Vector((0,0,1)))[0]
            if h: A.append([1,y*k]); c.append(h.z-.052*k-(.020 if yc+y*k>MID[b.n]+.35 else -.004))
    A=np.array(A); a=linprog([-len(A),-A[:,1].sum()],A_ub=A,b_ub=c,bounds=[(None,None),(-.45,.45)]).x; up=nrm(np.array([0,1.,a[1]])); m=np.eye(4); m[:3,:3]=np.c_[[-1.,0,0],up,np.cross([-1.,0,0],up)]; m[:3,3]=[0,yc,a[0]]; m=m@S(k); sling(K,'g2',.032,s=1)
    if b.kind=='face': m=T(*((-.42,.16) if b.n=='maggie' else (-.52,-.04)),0)@m@R('y',180)@S(.92)      # in the profile picture it hangs at the side with its sign to the front, or nobody would see what it is
    with on(K,back(K,MID[b.n])):
        e=lambda q,z:ap(m,np.c_[o*q,0*o[:,0]+z]); K.slab(o,m,.070,'g',.018); K.slab(o*.86,m@T(0,0,.034),.030,'g2',.010); K.slab(o*.79,m@T(0,0,.050),.026,'lt',.010); K.tube(e(1,.030),.036,'g2',K.n(10,6),closed=True); K.tube(e(.86,.046),.016,'g',K.n(8,5),closed=True)
        n=len(o); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[o,o[:1]],axis=0),axis=1))]
        for i in range(22 if K.q else 14):
            u=L_[-1]*(i+.5)/(22 if K.q else 14); q=np.array([np.interp(u,L_,np.r_[o[:,z_],o[0,z_]]) for z_ in (0,1)]); K.ball(m@T(q[0]*.93,q[1]*.93,.044),.019,'lt',10)
        for x,y,r,L in [(s*x_,y_,-s*r_,L_1) for s in (1,-1) for x_,y_,r_,L_1 in ((.17,.468,14,.150),(.30,.452,28,.120),(.455,.32,72,.120),(.460,.13,84,.150),(.435,-.08,98,.120),(.350,-.30,122,.120))]: K.blade(m@T(x,y,.0)@R('z',r),L,.044,'g',.0,.4,.0,.40,(7,5))      # rays, as round the throne
        # the sign: a dark 2 on the palest gold, crossed out by a bright X that lies over it
        a_=np.linspace(168,-36,K.n(22,11))*D; two=np.r_[np.c_[np.cos(a_)*.135,.115+np.sin(a_)*.135],[[-.135,-.215]],[[-.135,-.215]],[[.155,-.215]]]
        for q in (two[:-2],two[-2:]): K.tube(ap(m@T(0,.040,.066),np.c_[q,0*q[:,0]]),.042,'g3',K.n(10,6),up=[0,0,1.],flat=.55)
        for s in (1,-1): K.tube(ap(m@T(0,.026,.094),np.array([[-s*.255,.285,0],[0,0,.006],[s*.255,-.285,0]])),.036,'g2',K.n(10,6),up=[0,0,1.],flat=.65); K.tube(ap(m@T(0,.026,.113),np.array([[-s*.235,.262,0],[0,0,.006],[s*.235,-.262,0]])),.013,'lt',K.n(6,4)); [K.ball(m@T(x*.255,s*x*.285+.026,.092),.046,'g',14) for x in (1,-1)]
        K.ball(m@T(0,.026,.112)@S(1,1,.6),.050,'g',16)
        for r,L,w in ((52,.165,.055),(-52,.165,.055),(26,.20,.060),(-26,.20,.060),(0,.245,.066)): bough(K,m@T(0,.490,.016)@R('z',r),L,w,ink='lt' if r==0 else 'g')      # and life goes on: a shoot over its rim
        K.ball(m@T(0,.488,.034),.040,'lt',14); bough(K,m@T(0,-.560,.040)@R('z',180),.110,.045,ink='lt')
@world('mannajar','neck')      # 4  2:17, the golden jar of Heb 9:4
def mannajar(K):
    f=Nk(K); shine(K); y=vhang(-.105,.01,64); loop(K,f,y,.022,.0170,None,'g2',80); m=lie(f,0,-.11,-.36,.075,0)@T(0,-.150,0)@S(1.36)
    K.lathe([(.001,-.112),(.050,-.112),(.056,-.102),(.046,-.092),(.074,-.070),(.098,-.030),(.098,.010),(.078,.045),(.055,.060),(.053,.072),(.066,.080),(.066,.090),(.052,.090),(.048,.066),(.001,.060)],m,['g2']*3+['g']*3+['g2']+['g']*7,32)
    for s in (1,-1): K.tube(ap(m,spline(np.array([[s*.060,.068,0],[s*.112,.070,0],[s*.128,.028,0],[s*.096,-.008,0]]),K.n(12,7))),.0095,'g2',K.n(7,5))
    rn=np.random.default_rng(3); [K.ball(m@T(math.cos(i*2.4)*r,.078+h,math.sin(i*2.4)*r),.0165,'lt',8) for i,(r,h) in enumerate(((.0,.020),(.026,.012),(.026,.014),(.027,.010),(.026,.013),(.028,.010),(.012,.034)))]
    K.lathe([(.001,.0),(.060,.0),(.064,.008),(.050,.020),(.014,.028),(.010,.036),(.016,.046),(.001,.054)],m@T(.052,.112,-.006)@R('z',-48),'g',24); [K.ball(m@T(x,yy,.093-abs(x)*.4),.0095,'lt',7) for x,yy in ((0,-.010),(.034,-.012),(-.034,-.012),(.062,-.016),(-.062,-.016))]
    ringof(K,m@T(0,.098,-.030)@R('y',70),.018,.006,'g2',14,6)
def _stone(K,stone):
    f=Nk(K); shine(K); K.ink('stone',*stone); K.ink('mark','#c97b10','glory'); y=vhang(-.105,.01,64); loop(K,f,y,.022,.0170,None,'g2',80); m=lie(f,0,-.11,-.34,.052,0)@T(0,-.145,0)@S(1.38)
    K.field(lambda p:(np.linalg.norm(p/np.array([.086,.078,.040]),axis=1)*(1+.025*np.sin(p[:,0]*26+1)+.025*np.sin(p[:,1]*24))-1)*.040,(-.10,-.092,-.048),(.10,.092,.048),.0115,'stone',m=m)
    ringof(K,m@T(0,0,.002),.093,.0150,'g',40,9,sq=.92); ringof(K,m@T(0,0,-.006),.108,.0085,'g2',40,7,sq=.93); [K.ball(m@R('z',a)@T(0,.106,-.002),.0135,'lt',8) for a in range(0,360,45)]; [K.ball(m@R('z',a)@T(0,.076,.020),.0125,'g2',8) for a in (45,135,225,315)]
    for x,yy in ((.036,.020),(.046,-.001),(.028,-.023)): t=np.linspace(-x,x,K.n(9,5)); K.tube(ap(m,np.c_[t,yy+.004*np.sin(np.linspace(0,9,len(t))+yy*90),.0410-3.6*t**2-3.*yy**2]),.0045,'mark',4)
    ringof(K,m@T(0,.115,-.004)@R('y',65),.018,.0065,'g2',14,6)
@world('namestone','neck')      # 5  2:17
def namestone(K): _stone(K,('#ffffff','pearl'))
@world('namestoneg','neck')
def namestoneg(K): _stone(K,('#ffe596','glory'))
def slung(K,turn,L0,L1,rad,k,dy=0):
    """something long carried on the back like a hero's weapon, from L0 to L1 along its own y: it leans just as far back as head, ears and tail
    need, and lies on the back otherwise: the straightest line behind all of them. rad(y) = how thick it is there"""
    from scipy.optimize import linprog
    b=K.b; th=-turn*D; y0=MID[b.n]+dy+dict(roo=.10,wally=.10,paddy=.06).get(b.n,.04); d=np.array([-math.sin(th),math.cos(th)]); t=np.linspace(L0,L1,45); c=[]
    if not hasattr(b,'allT'): b.allT=BVHTree.FromPolygons(b.P.tolist(),b.F.tolist())
    for q in t:
        r=rad(q)*k; z=[]
        for x in (-1,-.5,0,.5,1):
            for y in (-1,0,1): h=b.allT.ray_cast(Vector((d[0]*q+x*r,y0+d[1]*q+y*r,-4)),Vector((0,0,1)))[0]; z.append(h.z if h else 9)
        c.append(min(min(z),-.05)-r-(.030 if y0+d[1]*q>MID[b.n]+.35 else -.012))
    a=linprog([-len(t),-t.sum()],A_ub=np.c_[np.ones(len(t)),t],b_ub=c,bounds=[(None,None),(-.55,.55)]).x
    up=nrm(np.array([d[0],d[1],a[1]])); z=nrm(np.array([0,0,-1.])-up*(-up[2])); m=np.eye(4); m[:3,:3]=np.c_[np.cross(up,z),up,z]; m[:3,3]=[0,y0,a[0]]; return m@S(k)
@world('scepter','body')      # 6  2:27  the owner: "make the iron scepter more grander": a king's, with a crown round its orb and dark iron wound about its staff
def scepter(K):
    shine(K); K.ink('g3','#7a3c06','glory'); k=dict(sunny=.86,finn=1.02,roo=1.22,wally=1.22).get(K.b.n,1.30); tu,dy=dict(finn=(64,-.1),wommy=(54,-.1),lumi=(54,0),sunny=(54,-.1),koda=(54,0),paddy=(54,-.1),kiki=(54,0),roo=(44,-.1),wally=(56,-.2),maggie=(54,0)).get(K.b.n,(54,0)); m=slung(K,tu,-.64*k,.84*k,lambda q:.165 if q>.36*k else .060 if q<-.56*k else .040,k,dy); sling(K,'g2',.026,s=1)
    with on(K,back(K,MID[K.b.n])):
        K.ball(m@T(0,-.655,0),.050,'lt',16); K.lathe([(.020,-.625),(.046,-.615),(.050,-.600),(.040,-.585),(.030,-.560),(.031,-.545),(.031,.300),(.034,.312),(.046,.330),(.034,.350),(.028,.366),(.052,.390),(.094,.430),(.104,.446),(.094,.460),(.001,.462)],m,['g2']*4+['g']*2+['g2']*3+['g']*4+['g2']*2,26)
        for p in (0,180): a=np.linspace(0,1,K.n(64,30,150)); w=a*2*np.pi*3.5+p*D; K.tube(ap(m,np.c_[np.sin(w)*.031,mix(-.36,.285,a),np.cos(w)*.031]),.0135,'g3' if p else 'lt',K.n(6,4))
        for y in (-.375,-.545): K.lathe([(.030,y-.018),(.050,y-.010),(.050,y+.010),(.030,y+.018)],m,'g2',22)
        a=np.linspace(0,1,K.n(40,18,90)); w=a*2*np.pi*6; K.tube(ap(m,np.c_[np.sin(w)*.031,mix(-.530,-.390,a),np.cos(w)*.031]),.0125,'g3',K.n(6,4))      # the grip
        K.ball(m@T(0,.575,0),.112,'g',28); [ringof(K,m@T(0,.575,0)@R('y',a_),.114,.0095,'g2',38,6) for a_ in (0,60,120)]
        K.lathe([(.120,.500),(.134,.498),(.142,.508),(.142,.532),(.134,.542),(.120,.540),(.120,.500)],m,['g2','g','g','g','g2','g2'],40); [K.ball(m@R('y',a_)@T(0,.520,.143),.0115,'lt',9) for a_ in range(0,360,30)]
        for n_ in range(8):      # the crown that holds the orb
            q=m@R('y',45*n_)@T(0,.535,.131)@R('x',13); big=n_%2==0; K.blade(q,.150 if big else .098,.050 if big else .038,'g',-.03,.45,.10,.2,(9,6)); K.ball(q@T(0,.157 if big else .103,-.004),.016 if big else .012,'lt',10); K.blade(q@T(0,.012,.008),.070 if big else .045,.022,'g3',-.01,.45,.10,.2,(6,4)) 
        for a_ in range(0,360,60): K.blade(m@R('y',a_)@T(0,.400,.050)@R('x',44),.110,.030,'g2',-.05,.35,.25,.2,(7,5))
        K.lathe([(.040,.680),(.046,.690),(.030,.704),(.024,.716),(.001,.718)],m,'g2',20); K.ball(m@T(0,.742,0),.034,'lt',16); [K.blade(m@R('y',a_)@T(0,.760,.0)@R('x',a2),.100 if a2==0 else .080,.034 if a2==0 else .028,'g',.0,.40,.2,.3,(7,5)) for a_,a2 in ((0,0),(90,0),(0,34),(90,34),(180,34),(270,34))]
@world('daystar','head')      # 7  2:28, 22:16  it floats over a thin ring
def daystar(K):
    shine(K); m=top(K,.030); ringof(K,m@T(0,.012,0)@R('x',90),.185,.0230,'g',52,9); [K.ball(m@R('y',a)@T(0,.018,.190),.027,'lt',11) for a in range(0,360,45)]
    q=m@T(0,.350,0)@S(1.12) if not getattr(K.b,'low',0) else m@T(0,.195,.12)@S(.80)      # in a picture without much room above the head it floats lower
    for r,R1,R2,d,ink in ((0,.235,.074,.062,'g'),(45,.150,.076,.050,'lt')):
        star(q@R('z',r),K,R1,R2,d,ink,4); star(q@R('z',r)@R('y',180),K,R1,R2,d,ink,4)
    K.ball(q@S(1,1,.9),.052,'lt',14)
    for x,y,s in ((.235,.16,.040),(-.215,.20,.032),(.20,-.15,.026),(-.225,-.10,.036)): star(q@T(x,y,.0),K,s,s*.32,.010,'lt',4); star(q@T(x,y,.0)@R('y',180),K,s,s*.32,.010,'lt',4)
@world('whiterobe','body')      # 8  3:5
def whiterobe(K):
    was=MID['wally']; MID['wally']=.62 if K.b.kind=='face' else was      # in the picture the belt would sit right under the chin
    try: _whiterobe(K)
    finally: MID['wally']=was
def _whiterobe(K):
    F_=_linen(K,('#ffffff','linen'),('#f7b52c','glory'),1); shine(K); a=np.linspace(0,360,K.n(56,28,130),endpoint=False)
    for d in (.034,-.034): K.tube(F_.on(a,.060 if K.b.n=='lumi' else .046,0*a+d),.0085,'lt',5,closed=True)      # a broad golden belt with a leaf clasp
    m=F_.M(0,.0,F_.r(0,0)*0+.070) if False else Ft(K,0,MID[K.b.n]-.02,.075); K.ball(m@S(1,1,.55),.052,'lt',18); ringof(K,m,.056,.012,'g2',28,7); [bough(K,m@T(s*.045,0,-.004)@R('z',-s*r),.125,.040,ink='g') for s in (1,-1) for r in (72,112)]
@world('whiterobeg','body')
def whiterobeg(K): _linen(K,('#ffdf86','glory'),('#f0a028','glory'))
@world('lifebook','neck')      # 9  3:5  open where the name stands
def lifebook(K):
    f=Nk(K); shine(K); y=vhang(-.09,.01,66); loop(K,f,y,.022,.0170,None,'g2',80); m=lie(f,0,-.10,-.33,.080,0)@T(0,-.135,0)@S(1.22)
    for s in (1,-1):
        q=m@R('y',-s*20)@T(s*.074,0,0); K.box(q,.148,.190,.016,'g',.012); K.box(q@T(-s*.003,0,.014),.132,.170,.020,'lt',.008)
        for i in range(5 if K.q else 3): w=.042 if i<4 else .022; K.tube(ap(q@T(-s*.002,0,.0265),np.array([[-w,.055-.026*i,0],[w,.055-.026*i,0]])),.0040,'g2',4)
        [K.ball(q@T(s*.062,u*.083,.004)@S(1,1,.8),.017,'g2',8) for u in (1,-1)]
    K.tube(ap(m,np.array([[0,-.098,-.004],[0,.098,-.004]])),.014,'g2',K.n(8,5)); P=spline(np.array([[.004,.02,.024],[.010,-.09,.022],[.002,-.135,.014],[.012,-.175,.012]]),K.n(12,6)); K.tube(ap(m,P),.012,'g',6,up=[0,0,1.],flat=.25); ringof(K,m@T(0,.112,-.004)@R('y',65),.018,.0065,'g2',14,6)
@world('pillar','body')      # 10  3:12  the owner: "at the back, like the iron scepter, make it look cool", "like a long pillar, almost like a weapon"
def pillar(K):
    shine(K); k=dict(sunny=.72,finn=.86,roo=1.0,wally=1.0,koda=.94).get(K.b.n,1.08); m=slung(K,-50 if K.b.n=='koda' else -36,-.60*k,.72*k,lambda q:.150 if q>.56*k else .105 if q<-.50*k else .078,k); m=T(-.05,.02,0)@m@T(0,.24,0) if K.b.kind=='face' else m; sling(K,'g2',.030,s=-1)      # in the profile picture it stands higher behind the shoulder
    with on(K,back(K,MID[K.b.n])):
        l0,l1=-.60,.72; sq=lambda A,y:(lambda a_:(A/np.maximum(np.abs(np.sin(a_)),np.abs(np.cos(a_)))**.94,y+0*a_))
        K.box(m@T(0,l0+.022,0)@R('x',-90),.215,.215,.044,'g2',.010); K.lathe([(.001,l0+.044),(.098,l0+.044),(.108,l0+.058),(.098,l0+.074),(.083,l0+.080),(.092,l0+.094),(.084,l0+.108),(.074,l0+.112)],m,['g']*4+['g2']*2+['g'],30)
        fl=lambda r:(lambda a_:r*(1-.17*(.5+.5*np.cos(10*a_))**2)); wavy(K,m,[(lambda a_,f=fl(mix(.076,.060,u)),y=mix(l0+.108,l1-.150,u):(f(a_),y+0*a_)) for u in (0,.33,.66,1)],'g',80)
        for y in (-.10,.16): K.lathe([(.070,y-.034),(.082,y-.030),(.086,y),(.082,y+.030),(.070,y+.034)],m,['g2','g','g','g2'],26); [K.ball(m@R('y',a_)@T(0,y,.086),.012,'lt',8) for a_ in range(-60,61,60)]      # the clasps the strap runs through
        K.lathe([(.060,l1-.156),(.078,l1-.150),(.078,l1-.138),(.064,l1-.132),(.074,l1-.112),(.092,l1-.090),(.001,l1-.086)],m,['g2']*3+['g']*3,30); [K.blade(m@R('y',a_)@T(0,l1-.140,.064)@R('x',16),.075,.026,'lt',.02,.35,.3,.2,(6,5)) for a_ in range(0,360,60)]
        for s in (1,-1):
            for z_ in (.068,-.068): a_=np.linspace(0,2.2*2*np.pi,K.n(30,14)); r=np.linspace(.050,.010,len(a_)); K.tube(ap(m@T(s*.090,l1-.082,z_)@R('y',0 if z_>0 else 180),np.c_[np.cos(a_+np.pi/2)*r*s*(1 if z_>0 else -1),np.sin(a_+np.pi/2)*r,0*a_]),.0105,'g2',K.n(7,5))
            K.tube(ap(m,np.array([[s*.090,l1-.082,-.072],[s*.090,l1-.082,.072]])),.034,'g',K.n(14,8))
        K.box(m@T(0,l1-.030,0)@R('x',-90),.250,.215,.030,'g2',.009); K.box(m@T(0,l1-.006,0)@R('x',-90),.280,.240,.020,'g',.007); star(m@T(0,l1-.078,.090),K,.030,.013,.010,'lt',5)
@world('threenames','head')      # 11  3:12, on the forehead as in 22:4
def threenames(K):
    f=H(K); shine(K); K.ink('g3','#7a3c06','glory'); y=lambda a:mix(.030,-.030,sm(30,150,side(a))); loop(K,f,y,tucked(K,y,.012),.011,.026,'g',90,10); [loop(K,f,lambda a,d=d:y(a)+d,tucked(K,y,.018),.0090,.0090,'g2',90,6) for d in (.030,-.030)]
    for a,h,w in ((0,.142,.225),(43,.114,.180),(-43,.114,.180)):
        m=f.M(a,y(float(a))+.006,.030); o=np.array([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2-.012],[w*.22,h/2],[0,h/2+(.034 if a==0 else .022)],[-w*.22,h/2],[-w/2,h/2-.012]]); K.slab(o,m,.032,'lt',.008); K.tube(ap(m,np.c_[o,0*o[:,0]+.012]),.0105,'g2',6,closed=True)
        for i in range(3 if a==0 else 2): x=w*(.34,.26,.34)[i]; t=np.linspace(-x,x,K.n(13,7)); K.tube(ap(m,np.c_[t,h*(.24-.27*i)+(-.004 if a else 0)+.0045*np.sin(np.linspace(0,14+3*i,len(t))),0*t+.0175]),.0058,'g3',4)
GLORY=['treefruit','lifecrown','lifeshield','mannajar','namestone','scepter','daystar','whiterobe','lifebook','pillar','threenames','throneseat']      # the throne is drawn in throne.py
