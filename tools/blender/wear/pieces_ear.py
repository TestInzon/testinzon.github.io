"""pieces_ear.py : what is worn on an ear, or beside the head by those whose ears don't show. All of it stays under the line where hats sit."""
from pieces import *
from pieces_body import patch,bag
def look_at(K,o,d,out=0.,roll=0.,up=(0,1,0),e=.03):
    """where a ray from o along d meets the character: +z back along the skin's own direction, +y up"""
    d=nrm(np.array(d,float)); u=nrm(np.cross(d,[.0,1,.01])); v=np.cross(u,d); P=[]
    for a,b in ((0,0),(e,0),(-e,0),(0,e),(0,-e)): h=K.b.whole.ray_cast(Vector(np.array(o)+u*a+v*b),Vector(d))[0]; P.append(np.array(h[:]) if h else None)
    c=P[0]; n=-d
    if all(p is not None for p in P): n=nrm(np.cross(P[1]-P[2],P[3]-P[4])); n=n if n@d<0 else -n; n=n if n@-d>.35 else nrm(n-d*.6)
    y=np.array(up,float); y=nrm(y-n*(n@y)); m=np.eye(4); m[:3,:3]=np.c_[np.cross(y,n),y,n]; m[:3,3]=c+n*out; return m@R('z',roll)
SIDE=dict(finn=(72,-.150),lumi=(72,-.150),sunny=(74,-.105),kiki=(66,-.120),maggie=(68,-.125))      # just under the hat line, on the character's own left
def beside(K,out=0.,roll=0.,da=0.,dy=0.,up=0.):
    a,y=SIDE[K.b.n]; k=1.
    if K.b.kind=='face': a-=dict(maggie=8,sunny=9).get(K.b.n,14); y,k=(-.085,.85) if K.b.n=='sunny' else (y,1.)      # turned a little towards whoever looks at the picture
    return H(K).M(a+da,y+dy,out,up=up,roll=roll,k=k)

@piece('dolphin-starfish','head')
def starfish(K):
    K.ink('star','#ff8f6b','shell',True); K.ink('star2','#ffb39a','shell',True); K.ink('dot','#fff0dc','pearl'); m=beside(K,.018,10)
    # five soft arms, melted together
    def fn(p):
        a=np.arctan2(p[:,0],p[:,1]); r=np.hypot(p[:,0],p[:,1]); k=(a+np.pi/5)%(2*np.pi/5)-np.pi/5; x=r*np.sin(k); y=r*np.cos(k); w=mix(.058,.022,np.clip(y/.150,0,1)); q=np.sqrt((x/w)**2+((np.maximum(y-.120,0))/.030)**2+(p[:,2]/mix(.040,.018,np.clip(y/.15,0,1)))**2); return (q-1)*.022
    K.field(fn,(-.17,-.17,-.05),(.17,.17,.05),.0135,'star',m=m)
    for i in range(5):
        for j,t in enumerate((.045,.075,.103,.126)): K.ball(m@R('z',72*i)@T(0,t,mix(.036,.017,t/.15)),.0115-.0018*j,'dot' if j%2==0 else 'star2',8)
    K.ball(m@T(0,0,.038),.014,'dot',10)
@piece('dolphin-headphones','head')
def headphones(K):
    f=H(K); K.ink('cup','#3d6fd1','plastic',True); K.ink('cup2','#2f58a8','plastic',True); K.ink('pad','#3a3f4c','rubber'); K.ink('ring','#eef3f8','silver'); K.ink('light','#7ff0d8','light'); 
    a=np.linspace(96,264,K.n(34,18,90)); y=mix(-.185,-.230,sm(96,150,np.minimum(a,360-a))); K.tube(f.on(a,.030,y),.019,'cup2',K.n(10,6),up=nrm(f.on(a,.05,y)-f.p(a,0*a,y)),flat=.55)
    for s in (1,-1):
        m=f.M(s*91,-.170,.012); q=m@R('x',90); K.lathe([(.060,-.012),(.098,-.010),(.112,.008),(.108,.030),(.090,.038),(.001,.038)],q,'pad',26); K.lathe([(.088,.034),(.100,.038),(.104,.054),(.092,.072),(.060,.082),(.001,.084)],q,['cup2','cup','cup','cup','cup'],28); K.lathe([(.058,.0815),(.064,.086),(.058,.0885),(.052,.0845)],q,'ring',26); K.lathe([(.001,.088),(.022,.087),(.026,.083)],q,'light',16)
        for r,w in ((.128,62),(.156,50)): n=K.n(12,7); t=np.linspace(-w,w,n)*D; K.tube(ap(m@T(0,0,.050),np.c_[s*np.cos(t)*r*0+np.sin(t)*r,np.cos(t)*r,0*t]),.0,'light',4) if 0 else None
        c=np.array([ap(m,np.array([[-s*.030,.0,.045]]))[0]])
@piece('wombat-ladybird','earL')
def ladybird(K):
    K.ink('red','#ee4b3c','shell',True); K.ink('black','#26222b','shell'); K.ink('white','#ffffff','plastic'); m=look_at(K,(.335,1.90,2),(0,0,-1),.012,-28)
    k=K.n(22,12); t=np.linspace(0,1,K.n(9,6)); p=np.c_[np.cos(t*np.pi/2)*.075,np.sin(t*np.pi/2)*.060]; K.lathe(np.r_[[[.001,0]],p],m@R('x',90)@S(1,1,-1)@S(1,1,1.22),'red',22); K.tube(ap(m,np.array([[0,.075,.030],[0,.045,.053],[0,0,.0625],[0,-.05,.050],[0,-.088,.012]])),.0045,'black',5)
    K.ball(m@T(0,.088,.018)@S(1,.8,.85),.040,'black',14)
    for s in (1,-1):
        K.ball(m@T(s*.022,.108,.036),.0125,'white',8); K.ball(m@T(s*.022,.1155,.0440),.0065,'black',6); K.tube(ap(m,spline(np.array([[s*.012,.115,.03],[s*.026,.142,.040],[s*.044,.152,.040]]),K.n(6,4))),.0040,'black',5); K.ball(m@T(s*.044,.152,.040),.0075,'black',6)
        for x,y in ((.030,.040),(.047,-.008),(.026,-.050)): z=.060*math.sqrt(max(0,1-(x/.075)**2-(y/.0915)**2)); n=nrm(np.array([x/.075**2,y/.0915**2,z/.06**2])); q=m@T(s*x,y,z)@R('y',s*math.degrees(math.atan2(n[0],n[2])))@R('x',-math.degrees(math.asin(n[1]))); K.ball(q@S(1,1,.28),.0165,'black',8)
        for y in (.045,.0,-.045): K.tube(ap(m,np.array([[s*.055,y,.016],[s*.080,y*1.12,.020],[s*.086,y*1.15,.012]])),.0050,'black',4)
@piece('wombat-pencil','head')
def pencil(K):
    K.ink('wood','#f6b63c','wood',True); K.ink('wood2','#de9a26','wood',True); K.ink('bare','#f3d8ae','wood'); K.ink('lead','#3a3640','plastic'); K.ink('rub','#f08a93','rubber'); silver(K)
    h=K.b.head.ray_cast(Vector((2,1.655,.06)),Vector((-1,0,0)))[0]; x=h.x+.030; P0,P1=(np.array([x,1.755,-.230]),np.array([x-.015,1.620,.190])) if K.b.kind!='face' else (np.array([x+.100,1.850,-.10]),np.array([x-.075,1.590,.240])); ax=nrm(P1-P0); m=np.eye(4); u=nrm(np.cross(ax,[0,1,0])); m[:3,:3]=np.c_[np.cross(ax,u),ax,u]; m[:3,3]=P0; L=np.linalg.norm(P1-P0); r=.026
    n=6; an=np.arange(n)*2*np.pi/n; ring=lambda r,y:np.c_[np.cos(an)*r,np.full(n,y),np.sin(an)*r]; V=np.concatenate([ring(r,.045),ring(r,L-.085)]); F=grid(2,n,True); K.add(ap(m,V),F[:,::-1],np.array(['wood','wood2']*3,object),20)
    K.lathe([(.001,-.018),(.018,-.018),(.025,-.010),(.026,.008)],m,'rub',14); K.lathe([(.027,.006),(.0285,.012),(.0265,.020),(.0285,.028),(.0265,.036),(.0275,.046),(.001,.046)],m,'silver',14); K.lathe([(.0255,L-.086),(.0095,L-.026)],m,'bare',12); K.lathe([(.0097,L-.027),(.001,L)],m,'lead',10)
@piece('turtle-pearl','head')
def pearl(K):
    K.ink('shell','#f7b7c2','shell',True); K.ink('shell2','#ee9cac','shell',True); K.ink('in','#fff1ec','pearl'); K.ink('pearl','#fffaf2','pearl'); m=beside(K,.020,-14)
    def half(m,ink,ink2,R_,flip):      # a fan with ribs
        a=np.linspace(-82,82,K.n(44,20,120))*D; t=np.linspace(0,1,K.n(8,5,20)); w=1+.055*np.cos(a*13)*1.; X=[];
        for z0,sg in ((0.,1),(-.010,-1)):
            for q in (t if sg>0 else t[::-1]): r=R_*q*(1+(w-1)*q); X.append(np.c_[np.sin(a)*r,np.cos(a)*r*.96-.055+.0*a,(.052*np.sin(np.pi*min(1,q*.80+.10))-.020+(w-1)*.10*q)+z0*np.ones(len(a))])
        V=np.concatenate(X); k=len(t); ik=np.repeat(np.array([ink if i%2 or i<k-3 else ink2 for i in range(k-1)]+[ink]+['in']*(k-1),object),len(a)-1); F=grid(2*k,len(a)); K.add(ap(m,V),F,ik,70)
    half(m@T(0,-.030,.022)@R('x',62),'in','in',.150,0); half(m@T(0,-.010,.000)@R('x',8),'in','shell2',.165,0); 
    K.ball(m@T(0,.022,.060),.044,'pearl',18); K.ball(m@T(0,-.066,.012)@S(1.5,.8,.8),.026,'shell2',10)
@piece('turtle-snail','head')
def snail(K):
    K.ink('home','#f2a65a','shell',True); K.ink('home2','#d9823a','shell',True); K.ink('body','#cfe3a0','rubber'); K.ink('dark','#2b2630','plastic'); K.ink('white','#ffffff','plastic'); K.ink('blush','#f3a0a0','petal'); m=beside(K,.020,4,10,-.055)@S(.9)
    P=spline(np.array([[-.150,-.055,.004],[-.09,-.062,.012],[.0,-.062,.018],[.075,-.052,.022],[.112,-.010,.028],[.122,.045,.034]]),K.n(16,9)); t=np.linspace(0,1,len(P)); K.tube(P@m[:3,:3].T+m[:3,3],np.interp(t,[0,.15,.6,.85,1],[.008,.024,.031,.032,.034]),'body',K.n(12,7),up=m[:3,2],flat=.80); K.ball(m@T(.124,.060,.036)@S(1,1,.9),.039,'body',14)
    n=K.n(46,24,120); a=np.linspace(0,2*np.pi*2.35,n); r=.088*np.exp(-.190*a); w=.050*np.exp(-.165*a); C=np.c_[-.030+np.cos(a-1.4)*r*1.,.030+np.sin(a-1.4)*r,.030+.026*(1-np.exp(-.22*a))]; K.tube(ap(m,C),w,'home',K.n(12,7),up=m[:3,2],flat=.85,stripe=lambda u:'home2' if int(u*18)%3==2 else 'home')
    for s,(x,y) in ((1,(.104,.128)),(-1,(.158,.122))): K.tube(ap(m,np.array([[.124+(x-.131)*.35,.088,.038],[x,y,.044]])),.0068,'body',6); K.ball(m@T(x,y+.006,.046),.0155,'white',10); K.ball(m@T(x+.002,y+.007,.0585),.0080,'dark',6)
    a=np.linspace(205,335,K.n(8,5))*D; K.tube(ap(m,np.c_[.134+np.cos(a)*.016,.058+np.sin(a)*.012,0*a+.0725]),.0032,'dark',4); K.ball(m@T(.108,.050,.066)@S(1,.7,.4),.0085,'blush',6)
@piece('cockatoo-sunflower','head')
def sunflower(K):
    K.ink('petal','#ffc531','petal',True); K.ink('petal2','#f5a81f','petal',True); K.ink('seed','#7a4a2a','wood'); K.ink('seed2','#a06a3a','wood'); K.ink('leaf','#6fb254','leaf'); m=beside(K,.020,0)
    for s in (150,205): K.blade(m@R('z',s)@R('x',6),.150,.042,'leaf',.0,.6,.25,.16,(6,5))
    for i in range(13): K.blade(m@T(0,0,-.004)@R('z',360/13*i+13)@T(0,.03,0),.105,.026,'petal2',.012,.5,.3,.25,(5,4))
    for i in range(13): K.blade(m@T(0,0,.007)@R('z',360/13*i)@T(0,.03,0),.098,.025,'petal',.018,.5,.3,.25,(5,4))
    K.lathe([(.001,-.002),(.056,-.002),(.063,.008),(.056,.022),(.034,.028),(.001,.029)],m@R('x',90),'seed',22)
    if K.q:
        N=34 if K.q==1 else 80
        for j in range(N): t=j*2.39996; q=math.sqrt((j+.5)/N); K.ball(m@T(math.cos(t)*q*.053,math.sin(t)*q*.053,.0275-.012*q**4),.0058*(34/N)**.35,'seed2' if j%2 else 'seed',5)
@piece('cockatoo-comb','head')
def comb(K):
    gold(K); K.ink('gem','#f291b8','shell',True); K.ink('leafy','#fff1c8','pearl'); m=beside(K,.022,-24,5,.055)
    a=np.linspace(0,np.pi,K.n(20,11)); o=np.r_[np.c_[-np.cos(a)*.105,np.sin(a)*.062+.018],[[.105,-.012],[-.105,-.012]]]; K.slab(o,m,.022,'gold',.006)
    for i in range(9): x=-.092+i*.023; K.box(m@T(x,-.058,0),.0105,.100,.013,'gold',.0045)
    for x,y,r in ((0,.045,.022),(-.045,.030,.015),(.045,.030,.015)): K.lathe([(.001,.0),(r*1.25,.0),(r*1.2,.006),(r*.95,.008),(r*.55,r*.62),(.001,r*.72)],m@T(x,y,.009)@R('x',90),['gold']*3+['gem']*2,[8,12,20][K.q],18)
    for x in (-.075,.075): K.ball(m@T(x,.010,.010),.0095,'leafy',8)
@piece('koala-gumflower','earL')
def gum(K):
    K.ink('hair','#ff7f8e','petal',True); K.ink('hair2','#ff9fa6','petal',True); K.ink('tip','#ffe08a','petal'); K.ink('cap','#8fb27a','leaf'); K.ink('leaf','#6f9d72','leaf'); K.ink('leaf2','#8bb58a','leaf'); m=look_at(K,(.640,1.398,2),(0,0,-1),.012,0)
    for d,L,i in ((158,.20,0),(208,.17,1),(116,.15,1)): K.blade(m@R('z',-d)@R('x',10),L,.030,'leaf2' if i else 'leaf',.012,.7,.2,.14,(7,5))
    for x,y,r,sd in ((.0,.012,.082,1),(.082,-.058,.058,2),(-.052,-.062,.052,3)):
        q=m@T(x,y,.016); K.lathe([(.001,-.018),(r*.32,-.012),(r*.44,.010),(r*.36,.020),(.001,.022)],q@R('x',90),'cap',12); n=[14,34,90][K.q]; rn=np.random.default_rng(sd)
        for i in range(n): u=(i+.5)/n; t=i*2.39996; e=math.radians(12+62*math.sqrt(u)); d=np.array([math.sin(e)*math.cos(t),math.sin(e)*math.sin(t),math.cos(e)]); L=r*rn.uniform(.88,1.08); P=ap(q,np.array([[0,0,.012]+d*r*.18,d*L*.6+[0,0,.014],d*L+[0,0,.006]])); K.tube(P,[.0046,.0042,.0036] if K.q else .0065,'hair' if i%3 else 'hair2',[3,4,6][K.q]); K.ball(T(*P[-1]),.0068 if K.q else .0095,'tip',[4,5,8][K.q])
@piece('koala-sign','earL')
def sign(K):
    K.ink('card','#4c78c4','paper',True); K.ink('card2','#3a5f9f','paper',True); K.ink('moon','#ffe08a','paper'); K.ink('zed','#fffaf0','paper'); K.ink('cord','#f6ead6','straw'); m=look_at(K,(.600,1.360,2),(0,0,-1),.030,-7)
    q=m@T(0,-.085,.0); w,h=.092,.115; e=[]; 
    for i,(a,b) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))): t=(np.linspace(0,90,K.n(4,3,10))+i*90)*D; e+=list(np.c_[a*(w-.022)+np.cos(t)*.022,b*(h-.022)+np.sin(t)*.022])
    K.slab(np.array(e),q,.014,'card',.004,back='card2'); K.tube(ap(q@T(0,0,.0085),np.array(e)*.90 @ np.array([[1,0,0],[0,1,0]])),.0032,'zed',4,closed=True)
    r=.050; a=np.linspace(-118,118,K.n(16,9,16))*D; o=np.c_[-np.cos(a)*r,np.sin(a)*r]; b=a[::-1]; cx=.26*r; tx,ty=-np.cos(118*D)*r-cx,np.sin(118*D)*r; r2=np.hypot(tx,ty); b=np.linspace(1,-1,K.n(16,9,16))*(np.pi-np.arctan2(ty,tx)); i_=np.c_[cx-np.cos(b)*r2,np.sin(b)*r2]; K.slab(np.r_[o,i_[1:-1]],q@T(-.026,-.044,.011)@R('z',-14),.007,'moon',.0015)
    for x,y,s in ((.022,.016,.018),(.044,.052,.024),(.020,.090,.017)):      # three letters everybody knows: z z z
        for (x0,y0),(x1,y1) in (((-1,1),(1,1)),((1,1),(-1,-1)),((-1,-1),(1,-1))): K.tube(ap(q@T(x,y-.012,.0115)@R('z',-8),np.array([[x0*s*.6,y0*s*.62,0],[x1*s*.6,y1*s*.62,0]])),s*.17,'zed',5)
    t=np.linspace(-1,1,K.n(16,9)); K.tube(ap(m,np.c_[t*.070,.028+.075*(1-t**2),-.004+.0*t-.030*(1-np.abs(t))]),.0065,'cord',K.n(6,4)); K.ball(m@T(.070,.026,.000),.0115,'cord',8); K.ball(m@T(-.070,.026,.000),.0115,'cord',8)
@piece('platypus-dragonfly','earL')
def dragonfly(K):
    K.ink('body','#2aa7c9','shell',True); K.ink('body2','#1c7f9d','shell',True); K.ink('wing','#d9f3f8','glass'); K.ink('vein','#8fcfe0','glass'); K.ink('eye','#e85b4a','shell'); m=look_at(K,(.480,1.790,2),(0,0,-1),.026,62)
    P=np.array([[0,.030,.012],[0,-.02,.010],[0,-.10,.004],[0,-.175,-.004],[0,-.215,-.004]]); C=spline(P,K.n(22,12)); K.tube(ap(m,C),np.interp(np.linspace(0,1,len(C)),[0,.12,.28,.36,.9,1],[.018,.026,.022,.0125,.0115,.008]),'body',K.n(10,6),stripe=lambda u:'body2' if u>.3 and int(u*20)%2 else 'body'); K.ball(m@T(0,.052,.014),.022,'body2',12)
    for s in (1,-1):
        K.ball(m@T(s*.018,.060,.022),.0170,'eye',10)
        for d,L,w in ((76,.205,.030),(106,.185,.034)): g=m@T(s*.014,.006 if d<90 else -.018,.028)@R('z',-s*d)@R('x',14 if s>0 else 58); K.blade(g,L,w,'wing',.0,-.1,.05,.07,(8,5)); K.tube(ap(g,np.array([[-w*.25*s,.012,.004],[-w*.45*s,L*.5,.005],[-w*.15*s,L*.92,.004]])),.0026,'vein',4); K.ball(g@T(-w*.30*s,L*.86,.004)@S(.6,1.4,.4),.0085,'body2',6)
@piece('kookaburra-butterfly','head')
def butterfly(K):
    K.ink('wing','#ff9f43','petal',True); K.ink('wing2','#f07c22','petal',True); K.ink('edge','#4a2c38','petal'); K.ink('dot','#fff6e6','petal'); K.ink('body','#4a2c38','cloth'); m=beside(K,.016,-16) if K.b.kind=='face' else beside(K,-.003,-16)@R('x',-13)
    def wing(g,pts,s):
        o=spline(np.array(pts),K.n(26,14,70),closed=True)*[s,1]; c=o.mean(0); K.slab(o,g,.008,'edge',.003); K.slab(c+(o-c)*.80,g@T(0,0,.0045),.006,'wing',.0025); K.slab(c+(o-c)*[.42,.42]+[-s*.010,0],g@T(0,0,.0085),.005,'wing2',.002); return o,c
    for s in (1,-1):
        g=m@R('y',-s*26)@T(0,0,.008); o,c=wing(g,[(.008,.010),(.035,.075),(.095,.128),(.150,.122),(.158,.075),(.120,.030),(.060,.002)],s); [K.ball(g@T(s*x,y,.006)@S(1,1,.4),r,'dot',6) for x,y,r in ((.138,.104,.0085),(.146,.080,.0065),(.120,.116,.0065))]
        o,c=wing(g@T(0,0,-.004),[(.008,-.004),(.055,-.004),(.105,-.030),(.112,-.075),(.078,-.105),(.040,-.085),(.015,-.040)],s); [K.ball(g@T(s*x,y,.003)@S(1,1,.4),r,'dot',6) for x,y,r in ((.100,-.070,.007),(.083,-.092,.006))]
        K.tube(ap(m,spline(np.array([[s*.005,.058,.022],[s*.020,.098,.034],[s*.046,.122,.038]]),K.n(7,4))),.0032,'body',4); K.ball(m@T(s*.046,.122,.038),.0068,'body',6)
    K.tube(ap(m,np.array([[0,.060,.018],[0,.030,.020],[0,-.02,.018],[0,-.075,.012]])),[.012,.0145,.0115,.006],'body',K.n(8,6)); K.ball(m@T(0,.066,.020),.0145,'body',10)
@piece('kookaburra-mic','head')
def mic(K):
    f=K.b.frame('head',[0,1.42,.09],0); K.ink('case','#3a4050','plastic',True); K.ink('case2','#2a2f3c','plastic',True); silver(K); K.ink('foam','#4a5060','cloth'); K.ink('lamp','#5fe08a','light'); m=f.M(88,-.020,.012); q=m@R('x',90); K.lathe([(.001,-.006),(.050,-.006),(.058,.004),(.056,.020),(.044,.030),(.001,.032)],q,['case2','case','case','case','case'],24); K.lathe([(.030,.031),(.034,.035),(.028,.037),(.024,.033)],q,'silver',20); K.ball(m@T(0,0,.034)@S(1,1,.5),.012,'lamp',10)
    a=np.linspace(92,268,K.n(30,14)); K.tube(f.on(a,.014,mix(-.015,-.075,np.sin((a-92)/176*np.pi))),.0105,'case2',K.n(8,5),up=nrm(f.on(a,.05,.0+0*a)-f.p(a,0*a,.0+0*a)),flat=.5)      # the band, round the back of the head to a small pad on the other side
    K.lathe([(.001,-.006),(.034,-.006),(.040,.003),(.038,.014),(.030,.020),(.001,.021)],f.M(-88,-.020,.012)@R('x',90),['case2','case','case','case','case'],20)
    A=np.array([[86,-.035,.030],[70,-.120,.045],[54,-.195,.060],[40,-.225,.080]]); P=np.array([f.on(x,o,y) for x,y,o in A]); C=spline(P,K.n(16,9)); K.tube(C,.0085,'silver',K.n(7,5)); d=nrm(C[-1]-C[-3]); K.ball(T(*(C[-1]+d*.020)),.034,'foam',14); K.lathe([(.017,-.012),(.024,-.004),(.026,.006)],T(*(C[-1]-d*.004))@np.block([[np.c_[nrm(np.cross(d,[0,0,1])),d,nrm(np.cross(nrm(np.cross(d,[0,0,1])),d))],np.zeros((3,1))],[0,0,0,1]]),'silver',14)
@piece('kangaroo-desertpea','earL')
def pea(K):
    K.ink('red','#f0413a','petal',True); K.ink('red2','#d62f30','petal',True); K.ink('eye','#241a22','shell'); K.ink('glint','#fff3ee','plastic'); K.ink('leaf','#a5c493','leaf'); K.ink('leaf2','#86ab79','leaf'); m=look_at(K,(.300,1.745,2),(0,0,-1),.012,-24)
    for d,L in ((-112,.15),(-150,.13),(122,.15),(160,.13)): K.blade(m@R('z',d)@R('x',10),L,.030,'leaf' if int(d)%4 else 'leaf2',.010,.5,.2,.16,(6,4))
    for x,y,r,k in ((.0,.040,0,1.),(.074,-.030,-38,.84),(-.066,-.036,34,.84)):
        g=m@T(x,y,.022)@R('z',r)@S(k); K.blade(g@T(0,.0,0)@R('x',6),.135,.054,'red',.020,.5,.22,.22,(7,6)); K.blade(g@T(0,.004,.006)@R('z',180)@R('x',14),.145,.042,'red2',.028,.6,-.25,.30,(7,6)); K.ball(g@T(0,.004,.020)@S(1,.90,.70),.027,'eye',14); K.ball(g@T(-.008,.013,.0385),.0058,'glint',6)

@piece('kangaroo-plaster','earL')
def plaster(K):
    K.ink('tape','#f7c9a0','cloth',True); K.ink('tape2','#efb585','cloth',True); K.ink('pad','#fff6ea','cloth'); K.ink('hole','#d99a68','cloth'); 
    # two of them crossed, high on the ear, laid on its skin
    c=look_at(K,(.345,1.825,2),(0,0,-1),0,-20,e=.02)
    for j,(ro,o) in enumerate(((38,.010),(-52,.018))):
        n,m_=K.n(16,9,50),K.n(6,4,16); u=np.linspace(-1,1,n); v=np.linspace(-1,1,m_); L,w=.078,.027; cap=np.sqrt(np.clip(1-np.clip((np.abs(u)*L-(L-w))/w,0,1)**2,.10,1)); P=np.zeros((n,m_,3)); g=c@R('z',ro)
        for a in range(n):
            for b in range(m_): q=ap(g,np.array([[v[b]*w*cap[a],u[a]*L,.0]]))[0]; h=K.b.whole.ray_cast(Vector((q[0],q[1],2)),Vector((0,0,-1)))[0]; P[a,b]=(q[0],q[1],h.z if h and abs(h.z-q[2])<.10 else q[2])
        P[...,2]=ni.gaussian_filter(P[...,2],(1.2,.8),mode='nearest'); nn=nrm(np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0))); nn=nn*np.sign(nn[...,2:3]); top=P+nn*(o+.007); bot=P+nn*(o-.004); V=np.concatenate([top,bot[:,::-1]],1); K.add(V.reshape(-1,3),grid(n,2*m_,True),'tape' if j else 'tape2',60)
        i0=[int(np.argmin(np.abs(u-s*.34))) for s in (-1,1)]
        if j: Q=top[i0[0]:i0[1]+1,:]; nq=nn[i0[0]:i0[1]+1]; k0,k1=Q.shape[:2]; K.add((Q+nq*.003).reshape(-1,3),grid(k0,k1),'pad',60)
        for s in (-1,1):
            for t in (.56,.74):
                for b in (-.4,.4): a_=int(np.argmin(np.abs(u-s*t))); b_=int(np.argmin(np.abs(v-b))); p=top[a_,b_]; K.ball(T(*p)@S(1,1,.35),.0050,'hole',5)
@piece('magpie-jewels','head')
def jewels(K):
    gold(K); g=[('a','#e9503f'),('b','#3f74d8'),('c','#2fae72'),('d','#8d5fd0'),('e','#f2b53a'),('f','#35b6c4')]; [K.ink(n,c,'glass',n=='b') for n,c in g]; K.ink('pearl','#fff6ea','pearl'); m=beside(K,.020 if K.b.kind=='face' else .013,-20); a=np.linspace(0,2*np.pi,K.n(26,14),endpoint=False); K.slab(np.c_[np.cos(a)*.128,np.sin(a)*.058*(1+.0*a)],m,.018,'gold',.006)
    def gem(q,r,h,n,ink): K.lathe([(r*1.20,.0),(r*1.22,.005),(r*1.04,.009)],q@R('x',90),'gold',[8,n*2,n*4][K.q]); a=(np.arange(n)+.5)*2*np.pi/n; ring=lambda k,z,o=0:np.c_[np.cos(a+o)*k,np.sin(a+o)*k,np.full(n,z)]; V=np.r_[ring(r,.006),ring(r*.86,h*.6,np.pi/n),ring(r*.52,h),[[0,0,h]]]; F=[]; F+=[[i,(i+1)%n,n+i,n+i] for i in range(n)]+[[(i+1)%n,n+(i+1)%n,n+i,n+i] for i in range(n)]; F+=[[n+i,n+(i+1)%n,2*n+(i+1)%n,2*n+(i+1)%n] for i in range(n)]+[[n+i,2*n+(i+1)%n,2*n+i,2*n+i] for i in range(n)]; F+=[[2*n+i,2*n+(i+1)%n,3*n,3*n] for i in range(n)]; K.add(ap(q,V),np.array(F),ink,4)
    gem(m@T(0,0,.008),.040,.030,8,'b')
    for x,r,i in ((-.060,.0235,'a'),(.060,.0235,'c'),(-.099,.0165,'d'),(.099,.0165,'e')): gem(m@T(x,0,.008),r,r*.78,6,i)
    for t in (52,90,128,232,270,308): K.ball(m@T(math.cos(t*D)*.082*1.,math.sin(t*D)*.060,.010),.0095,'pearl',8)
    for i,(x,L) in enumerate(((-.050,.050),(.0,.066),(.050,.050))): K.tube(ap(m,np.array([[x,-.050,.008],[x,-.050-L*.55,.008]])),.0035,'gold',4); gem(m@T(x,-.056-L*.62,.004),.0125,.012,6,'fea'[i])
@piece('magpie-ticket','head')
def ticket(K):
    K.ink('paper','#ffe3a6','paper',True); K.ink('paper2','#f1c97a','paper',True); K.ink('ink','#8a4f3a','paper'); K.ink('stamp','#d8574a','paper'); m=beside(K,.026 if K.b.kind=='face' else .013,24,-4,-.01)@R('x',0 if K.b.kind=='face' else 5); w,h,r=.150,.078,.018; o=[]; 
    for (x0,y0,x1,y1) in ((-w,-h,w,-h),(w,h,-w,h)): o+= [(x0,y0)]+[(x0+(x1-x0)*.0,y0)][:0]; o+=[(x1,y1)]; t=np.linspace(-90,90,K.n(7,5))*D; s=np.sign(x1); o+=[(s*(w-np.cos(q)*r),s*np.sin(q)*r) for q in t]
    K.slab(np.array(o),m,.010,'paper',.003,back='paper2'); q=m@T(0,0,.0060); f_=np.array([[-w*.86,-h*.78],[w*.86,-h*.78],[w*.86,h*.78],[-w*.86,h*.78]]); K.tube(ap(q,np.c_[f_,0*f_[:,0]]),.0028,'ink',4,closed=True)
    for i in range(7): K.box(q@T(.066,-h*.62+i*h*.205,.000),.0050,.0085,.003,'ink',.001)
    # a little museum with four columns
    g=q@T(-.030,0,.001); K.slab(np.array([[-.062,.018],[.062,.018],[0,.050]]),g,.004,'ink',.001); K.box(g@T(0,.011,0),.118,.008,.004,'ink',.001); [K.box(g@T(x,-.014,0),.012,.036,.004,'ink',.001) for x in (-.045,-.015,.015,.045)]; K.box(g@T(0,-.038,0),.124,.009,.004,'ink',.001)
    star(q@T(.108,0,.002)@R('z',10),K,.027,.012,.006,'stamp')
