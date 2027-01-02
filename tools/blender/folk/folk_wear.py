"""folk_wear.py OUT [names] : what the villagers who stroll in the world wear (folk_body.py, folk_smooth.py), each a thing or two that says who they are: Nana Plum's round glasses and knitted shawl,
Skipper Gus's cap and collar, Bibi's flower, Nilo's straw hat, Dottie's scarf and pencil, Bean's cap with a propeller, Zuzu's bow. Built with the merchants' own parts (tools/blender/quokka/kit.py)"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE+'/../quokka',HERE+'/../wear']
from kit import *
import body as _b, merchants as Mc
_b.FILE=lambda n:'merchants/'+n
gold=lambda K:K.ink('gold','#e8b13a','gold')
def folk(name,kind,hat):
    b=Body(name,kind); b.hat=hat; b.ear=[]
    if hat:
        g=b.g; P=g['P'].copy(); n=np.array(b.bones)
        for s,sg in (('L',1),('R',-1)): w=(g['W']*(n=='ear'+s)[g['J']]).sum(1)[:,None]; o=b.rest['ear'+s]; to=(P-o)@R('z',sg*EARS['turn'])[:3,:3].T+o+[sg*EARS['out'],-EARS['down'],0]; P=P+(to-P)*w
        b.P=P; b.whole=BVHTree.FromPolygons(P.tolist(),b.allF.tolist())
        for s in 'LR':
            w=(g['W']*(n=='ear'+s)[g['J']]).sum(1); V=b.P[w>.75]; _,_,A=np.linalg.svd(V-V.mean(0)); c=(V.min(0)+V.max(0))/2; q=(V-c)@A.T; b.ear.append((c+(q.max(0)+q.min(0))/2@A,A,(q.max(0)-q.min(0))/2))
    return b
def part(K,L,name='hat'): [p.update(part=name) for p in K.parts[L:]]
def shawl(K,inks,line,lo=((0,.02),(14,.035),(40,.045),(75,.060),(110,.050),(150,-.010),(180,-.030))):
    """a broad knitted cloth round the shoulders, crossed on the chest, in soft stripes, with a fringe"""
    f=Bo(K); n=Ne(K); nx=K.n(60,30); a=np.linspace(-180,180,nx+1); lo_=lambda a:np.interp(np.abs(a),*zip(*lo)); T_=np.linspace(0,1,K.n(13,8)); top=n.on(a,.012,.006+0*a); V=[]
    for t in T_: y=mix(.205,lo_(a),t); q=f.on(a,.016+.012*t+.004*np.sin(a*.22)*t,y); V.append(mix(top,q,min(1,t*3.2)) if t<.32 else q)
    ink=np.concatenate([np.full(nx,inks[int(i/ (len(T_)-1)*6.999)%len(inks)],object) for i in range(len(T_)-1)]); K.add(np.concatenate(V),grid(len(T_),nx+1),ink,80,flip=True); K.tube(f.on(a,.030,lo_(a)),.0085,line,6)
    for x in np.linspace(-176,176,K.n(45,23)): p=f.on(np.array([x,x]),.028,np.array([float(lo_(x)),float(lo_(x))-.036])); K.tube(p,.0052,line,4)
def collar(K,ink,line,knot):
    """a sailor's collar, closed behind"""
    f=Bo(K); n=Ne(K); nx=K.n(54,28); a=np.linspace(-180,180,nx+1); lo=lambda a:np.interp(np.abs(a),[0,14,40,75,110,150,180],[.085,.095,.120,.150,.120,.040,.020]); T_=np.linspace(0,1,K.n(8,5)); top=n.on(a,.012,.004+0*a); V=[]
    for t in T_: y=mix(.205,lo(a),t); q=f.on(a,.014+.010*t,y); V.append(mix(top,q,min(1,t*2.6)) if t<.38 else q)
    K.add(np.concatenate(V),grid(len(T_),nx+1),ink,80,flip=True); K.tube(f.on(a,.029,lo(a)+.020),.0055,line,5); q=f.M(0,.100,.030); [K.blade(q@R('z',180+s*24),.105,.028,knot,.010,.3,.3,.2,(6,5)) for s in (1,-1)]; K.ball(q,.024,knot,10)
def glasses(K,ink='gold',r=.092):
    L=len(K.parts); e=K.b.info['face']['eye']; Z=float(max(K.b.head.ray_cast(Vector((s*e['x']*k,e['y'],2)),Vector((0,0,-1)))[0].z for s in (1,-1) for k in (.9,1.,1.1)))+.020
    for s in (1,-1):
        q=T(s*e['x'],e['y']-.006,Z-.028)@R('y',s*20); ringof(K,q@T(0,0,.018),r,.0098,ink,34,8); er=K.b.rest['ear'+('L' if s>0 else 'R')]; A=ap(q,np.array([[s*(r-.002),.020,.014]]))[0]; n_=K.n(18,11); W=mix(A,np.array([er[0]+s*.050,er[1]-.035,er[2]+.004]),np.linspace(0,1,n_)[:,None])
        for _ in range(70):
            W[1:-1]=(W[:-2]+W[2:])/2
            for i in range(1,n_): k=K.b.head.find_nearest(Vector(W[i])); W[i]=np.array(k[0])+np.array(k[1])*(.0075 if i<n_-1 else -.004)
        K.tube(W,.0068,ink,6)
    K.tube(np.array([[-(e['x']-r+.006),e['y']+.012,Z+.012],[0,e['y']+.024,Z+.030],[e['x']-r+.006,e['y']+.012,Z+.012]]),.0082,ink,6); part(K,L)
def possum(K):
    glasses(K,gold(K)); K.ink('p1','#7a4b8e','knit'); K.ink('p2','#9a69ad','knit'); K.ink('p3','#f3dcc0','knit'); shawl(K,['p1','p2','p1','p3','p1','p2','p1'],'p3'); K.ink('pl','#5b2a66','shell'); K.ink('lf','#7ab552','leaf'); m=Bo(K).M(0,.135,.046); K.ball(m@S(1,1.06,.8),.036,'pl',14); [K.blade(m@T(.004*s,.030,.004)@R('z',s*-52),.046,.014,'lf',.004,.6,.2,.2,(5,4)) for s in (1,-1)]
def pelican(K):
    K.ink('w','#fffaf0','cloth'); K.ink('navy','#2c4672','cloth'); K.ink('peak','#22304c','plastic'); gold(K); f=Hd(K); i=np.where(np.abs(f.A-180)<=26)[0]; f.G[:,i]=mix(f.G[:,[i[0]-1]],f.G[:,[i[-1]+1]],np.linspace(0,1,len(i)))      # the tuft of feathers doesn't push the cap out
    f=hat(K,'w',.172,((0,1.),(.24,1.03),(.40,1.17),(.62,1.24),(.84,1.10),(1,.80)),band='navy',bh=(-.004,.044),hem='navy',y0=.030); L=len(K.parts); n=K.n(18,10); a=np.linspace(-58,58,n+1); w=.082*np.cos(a*D*1.5).clip(0,1)**.7
    Q=[f.on(a,.020,.040+0*a),f.on(a,.022+w*1.2,.022-.014*np.cos(a*D)),f.on(a,.022+w*1.17,.010-.014*np.cos(a*D)),f.on(a,.016,.024+0*a)]; K.add(np.concatenate(Q),grid(4,n+1),'peak',60); K.tube(f.on(np.linspace(-60,60,K.n(20,12)),.032,.040),.0060,'gold',6)
    m=f.M(0,.098,.046,up=-16); ringof(K,m@T(0,.024,0),.009,.0040,'gold',12,5); K.tube(ap(m,np.array([[0,.016,0],[0,-.022,0]])),.0050,'gold',5); K.tube(ap(m,np.array([[-.012,.006,0],[.012,.006,0]])),.0040,'gold',5); K.tube(ap(m,np.array([[-.026,-.006,0],[-.018,-.020,0],[0,-.026,0],[.018,-.020,0],[.026,-.006,0]])),.0050,'gold',5); part(K,L)
    K.ink('line','#fffaf0','cloth'); K.ink('knot','#e2553f','cloth'); collar(K,'navy','line','knot')
def bilby(K):
    K.ink('pt','#ff9db8','petal'); K.ink('pt2','#fff3f6','petal'); K.ink('core','#f7c93b','petal'); K.ink('lf','#7ab552','leaf'); f=Hd(K); L=len(K.parts); m=f.M(47,.022,.016,up=26)@S(1.45); [K.blade(m@R('z',x),.082,.024,'lf',.006,.6,.3,.18,(6,4)) for x in (118,196)]; K.flower(m@T(0,0,.014),.070,'pt',6,.36,k=(6,5)); K.flower(m@T(0,0,.024)@R('z',30),.042,'pt2',6,.36,k=(5,4)); part(K,L)
    K.ink('sc','#f4b63f','cloth'); K.ink('dot','#fff6e2','petal'); kerchief(K,'sc','dot')
def numbat(K):
    K.ink('straw','#f1cd7c','straw'); K.ink('band','#4f9a5a','cloth'); hat(K,'straw',.150,((0,1),(.80,.99),(.95,.95),(1,.80)),.115,.010,0,None,'band',(.014,.056),hem='band'); K.ink('gr','#4f9a5a','cloth'); K.ink('gr2','#3a7a46','cloth'); round_neck(K,['gr'],.026,.0,dip=.050,fold=.20); f=Bo(K); q=f.M(0,.140,.034,up=-6); [K.blade(q@R('z',180+s*26),.120,.030,'gr',.010,.3,.3,.2,(6,5)) for s in (1,-1)]; K.ball(q@S(1,1,.8),.024,'gr2',10)
def quoll(K):
    K.ink('t1','#2b9aa0','knit'); K.ink('t2','#f8efdc','knit'); f,_=None,None; round_neck(K,['t1','t1','t2'],.038,.0,n=18,dip=.030,fold=.12); f=Bo(K); W=K.n(5,3); h=K.n(14,9); P=[[f.on(24+(j/W*2-1)*9,.030+.008*math.cos(j/W*3),(.176-.276*i/h)) for j in range(W+1)] for i in range(h+1)]; V=np.array(P).reshape(-1,3); B=V-(V-[0,.45,0])*[.06,0,.06]; g=grid(h+1,W+1); ik=np.array([['t1','t1','t2'][(k//W)%3] for k in range(len(g))],object); K.add(V,g,ik,70,flip=True); K.add(B,g[:,::-1],ik,70,flip=True); [K.tube(np.array([P[-1][j],P[-1][j]-np.array([0,.034,0])]),.0060,'t2',4) for j in range(W+1)]
    K.ink('pen','#f6bf3a','plastic'); K.ink('wd','#f3d7a6','wood'); K.ink('ld','#3a3438','plastic'); K.ink('er','#f08aa2','plastic'); L=len(K.parts); e=Hd(K); a=e.on(64,.038,-.090); b_=e.on(100,.036,.070); d=nrm(b_-a); k=K.n(7,6); K.tube(np.array([a-d*.030,a+d*.170]),.0125,'pen',k); K.tube(np.array([a-d*.030,a-d*.046]),.0125,'er',k); K.tube(np.array([a+d*.170,a+d*.196]),np.array([.0125,.0055]),'wd',k); K.tube(np.array([a+d*.196,a+d*.206]),np.array([.0055,.001]),'ld',k); part(K,L)
def glider(K):
    K.ink('c1','#ef5b4c','cloth'); K.ink('c2','#ffd24d','cloth'); K.ink('c3','#4aa8ec','cloth'); K.ink('rod','#fff6e2','plastic'); K.ink('pr','#57c08a','plastic'); f=hat(K,'c1',.135,((0,1),(.30,.985),(.58,.90),(.80,.72),(.93,.46),(1,.20)),stripe=lambda h,x:['c1','c2','c3'][int(x*12)%3],band='c1',bh=(-.004,.026),hem='c1'); L=len(K.parts); t=f.p(0,0,.135); u=nrm(f.p(0,0,1.)-f.p(0,0,0.)); z=nrm(np.cross([1.,0,0],u)); m=np.eye(4); m[:3,:3]=np.stack([[1,0,0],u,z],1); m[:3,3]=t; K.ball(m,.022,'c1',10); K.tube(ap(m,np.array([[0,0,0],[0,.052,0]])),.0065,'rod',6); [K.blade(m@T(0,.056,0)@R('y',a)@R('z',-90)@R('y',24),.115,.026,'pr',.0,.0,.1,.22,(6,4)) for a in (20,200)]; K.ball(m@T(0,.060,0),.0135,'c2',8); part(K,L)
def lizard(K):
    K.ink('bow','#3f7fc4','cloth'); K.ink('bow2','#2c5d96','cloth'); f=Bo(K); n=Ne(K); round_neck(K,['bow2'],.013,.0,dip=.028,fold=.05); a,B=K.band; p=B[np.abs((a+180)%360-180).argmin()]; q=T(*(p+[0,-.006,.012]))@R('x',-8); [K.blade(q@R('z',s*90),.112,.054,'bow',.006,.0,.35,.30,(7,6)) for s in (1,-1)]; K.ball(q@T(0,0,.010)@S(1,1,.8),.024,'bow2',12)
# ---- the same bodies in another coat (folk-*.js, coat), dressed for their work in other places
def bib(K,c,c2):
    """the merchants' apron, tied behind for all to see: no shop hides their backs"""
    Mc.bib(K,c,c2); f=Bo(K); n=Ne(K); K.tube(n.on(np.linspace(160,200,9),.012,.004),.0085,'ap2',6); K.tube(f.on(np.linspace(146,214,15),.012,-.055),.0085,'ap2',6); q=f.M(180,-.055,.020); [K.blade(q@R('z',s*78),.085,.030,'ap2',.006,.0,.4,.25,(6,4)) for s in (1,-1)]; [K.blade(q@R('z',180+s*22),.105,.016,'ap2',.004,.0,.3,.25,(5,3)) for s in (1,-1)]; K.ball(q,.017,'ap2',8)
def farmer(K):
    """Harvest: a wide straw hat, dungarees' bib, an ear of wheat in the band"""
    K.ink('straw','#e9c06a','straw'); K.ink('band','#b8453a','cloth'); f=hat(K,'straw',.140,((0,1),(.55,.97),(.80,.86),(.94,.62),(1,.34)),.165,.030,.02,None,'band',(.010,.050),hem='band'); L=len(K.parts); K.ink('wh','#f2cf62','petal'); K.ink('st','#c9a240','leaf'); m=f.M(-40,.010,.024,roll=-42,up=-4); K.tube(ap(m,np.array([[0,-.03,0],[0,.10,.004]])),.0045,'st',5)
    for i in range(5): [K.blade(m@T(s*.006,.070+.024*i,.004)@R('z',-s*30),.036,.0095,'wh',.002,.5,.2,.6,(4,3)) for s in (1,-1)]
    K.blade(m@T(0,.186,.004),.040,.0095,'wh',.002,.5,.2,.6,(4,3)); part(K,L); bib(K,'#4f77b0','#f3d38a')
def mechanic(K):
    """the circuit: a cap, a dark blue bib with a pocket, a spanner in it, a red cloth round the neck"""
    K.ink('cap','#e2553f','cloth'); K.ink('w','#fffaf0','cloth'); K.ink('peak','#b8402e','cloth'); f=hat(K,'cap',.128,((0,1),(.35,.985),(.65,.90),(.85,.68),(.96,.40),(1,.18)),band='w',bh=(-.004,.026),hem='cap'); L=len(K.parts); n=K.n(18,10); a=np.linspace(-54,54,n+1); w=.100*np.cos(a*D*1.6).clip(0,1)**.6
    Q=[f.on(a,.018,.010+0*a),f.on(a,.020+w*1.2,-.004-.026*np.cos(a*D)),f.on(a,.020+w*1.17,-.016-.026*np.cos(a*D)),f.on(a,.014,-.006+0*a)]; K.add(np.concatenate(Q),grid(4,n+1),'peak',60); part(K,L); bib(K,'#33486e','#f2b23c'); f=Bo(K); K.ink('sp','#c9d2dc','gold'); m=f.M(9,.020,.036,roll=-14); K.box(m@T(0,-.01,0),.018,.110,.009,'sp',.004); ringof(K,m@T(0,.056,0),.017,.0068,'sp',12,5,a0=60,a1=360); kerchief(K,'cap',L=.060,w=.085)
def guard(K):
    """the lake and the beach: the quartered red and yellow cap of those who look after swimmers, a whistle, a ring to throw"""
    K.ink('r','#e2453c','cloth'); K.ink('y','#ffd23f','cloth'); hat(K,'r',.125,((0,1),(.35,.985),(.65,.90),(.85,.68),(.96,.40),(1,.18)),stripe=lambda h,x:['r','y'][int(x*4)%2],band='y',bh=(-.004,.022),hem='y'); f=Bo(K); K.ink('cord','#ffd23f','cloth'); K.ink('wh','#f2f4f6','plastic'); K.ink('red','#e2453c','plastic'); round_neck(K,['cord'],.009,.0,dip=.060,fold=.0); m=f.M(-6,.100,.030); K.lathe([(.001,-.014),(.024,-.014),(.027,-.006),(.027,.006),(.024,.014),(.001,.014)],m@R('x',90),'red',16); K.box(m@T(.026,.012,0),.034,.017,.017,'red',.005)
    a_,B=K.band; at=lambda x:B[np.abs((a_-x+180)%360-180).argmin()]; [K.tube(np.array([at(x),f.on(x*.5-3,.018,.130),m[:3,3]+[0,.014,.0]]),.0060,'cord',5) for x in (16,-16)]
    g=trunk(K.b).ray_cast(Vector((0,.42,-2)),Vector((0,0,1)))[0]; L=len(K.parts); q=T(0,.42,g.z-.052)@R('x',27); n=K.n(40,24); a=np.arange(n)*2*np.pi/n; P=ap(q,np.c_[np.cos(a)*.140,np.sin(a)*.140,0*a]); K.tube(P,.044,'red',K.n(12,7),closed=True,stripe=lambda x:'wh' if int(x*8)%2 else 'red'); part(K,L,'pack')
    P=laid(K,[f.on(x,.012,y) for x,y in ((160,-.06),(125,-.075),(90,-.060),(60,.0),(36,.07),(8,.135),(-24,.180),(-58,.212),(-95,.215),(-130,.180),(-160,.110))],.010,60); K.tube(P,.017,'cord',K.n(8,5),flat=.38,up=nrm(P-[0,.45,0]))
def lyrebird(K):
    """Lyle at the start line: a green cap with the race's own seal, 13 on it, and a chequered scarf"""
    K.ink('cap','#2b7a5a','cloth'); K.ink('band','#f7ecd4','cloth'); K.ink('peak','#1d5842','plastic'); K.ink('red','#c5392c','cloth'); K.ink('w','#fff6e2','cloth'); gold(K)
    f=hat(K,'cap',.160,((0,1.),(.24,1.03),(.42,1.15),(.64,1.20),(.84,1.06),(1,.74)),band='band',bh=(-.004,.040),hem='band',y0=.030,out=.006); L=len(K.parts); n=K.n(20,12); a=np.linspace(-62,62,n+1); w=.100*np.cos(a*D*1.42).clip(0,1)**.6
    Q=[f.on(a,.016,.050+0*a),f.on(a,.018+w*.6,.046-.006*np.cos(a*D)),f.on(a,.020+w*1.2,.026-.018*np.cos(a*D)),f.on(a,.020+w*1.18,.013-.018*np.cos(a*D)),f.on(a,.012,.030+0*a)]; K.add(np.concatenate(Q),grid(5,n+1),'peak',60)
    t=f.p(0,0,.206); K.ball(T(*t)@S(1,.6,1),.022,'band',10)
    r1=float(f.r(0,.030))+.006; m=T(*f.p(0,r1*1.19+.008,.116))@R('x',-4); k=K.n(40,20); q_=np.arange(k)*2*np.pi/k; r_=.050*(1+.085*np.cos(q_*10)) if K.n(2,1)==2 else .050+0*q_; V=np.concatenate([ap(m,np.c_[np.cos(q_)*r_*c_,np.sin(q_)*r_*c_,0*q_+z_]) for c_,z_ in((1.,-.006),(1.,.006),(.84,.012))]+[ap(m,np.array([[0,0,.012]]))]); i=np.arange(k); K.add(V,np.r_[grid(3,k,True),np.c_[i+2*k,np.roll(i,-1)+2*k,0*i+3*k,0*i+3*k]],'gold',40)
    K.add(np.concatenate([ap(m,np.c_[np.cos(q_)*.036,np.sin(q_)*.036,0*q_+.0145]),ap(m,np.array([[0,0,.0150]]))]),np.c_[i,np.roll(i,-1),0*i+k,0*i+k],'red',40)
    z=.0165; K.tube(ap(m,np.array([[-.0195,.008,z],[-.0125,.0145,z],[-.0125,-.0145,z]])),.0034,'w',5); K.tube(ap(m,np.array([[.000,.0120,z],[.008,.0150,z],[.0140,.0080,z],[.0065,.0010,z],[.0145,-.0075,z],[.008,-.0150,z],[.000,-.0115,z]])),.0034,'w',5); part(K,L)
    chequered(K)
def chequered(K):
    """a soft scarf in the squares of the finish line, tied in front, two ends of it on the chest"""
    K.ink('k1','#fbf4e4','knit'); K.ink('k2','#2a2d36','knit'); p0=len(K.parts); round_neck(K,['k1'],.046,-.010,n=18,dip=.030,flat=.78,fold=.06); k=K.n(12,7); q=K.parts[p0]; q['V']=q['V']*[.935,1,.985]; n=len(q['F']); i=np.arange(n); q['ink']=np.array(['k1','k2'],object)[((i//k)//K.n(3,2)+(i%k)//K.n(3,2))%2] if 'ink' in q else q.get('ink')
    f=Bo(K); m=f.M(4,.118,.040)
    K.ball(m@S(1.15,.9,.8),.036,'k2',12)
    for a0,s,l in((-2,-1,.150),(9,1,.185)):
        W=3 if K.n(2,1)==2 else 2; h=K.n(7,4); P=[[f.on(a0+s*i/h*8+(j/W*2-1)*(4.6+5.4*i/h),.030+.008*math.cos(j/W*3),(.118-l*i/h)) for j in range(W+1)] for i in range(h+1)]; V=np.array(P).reshape(-1,3); g=grid(h+1,W+1); e=np.arange(len(g)); ik=np.array(['k1','k2'],object)[(e//W+e%W+(s>0))%2]; K.add(V,g,ik,70,flip=True); K.add(V-(V-[0,.45,0])*[.05,0,.05],g[:,::-1],ik,70,flip=True)
ALL=dict(farmer=(farmer,1,'possum'),mechanic=(mechanic,1,'quoll'),guard=(guard,1,'bilby'),possum=(possum,0),pelican=(pelican,0),bilby=(bilby,0),numbat=(numbat,1),quoll=(quoll,0),glider=(glider,1),lizard=(lizard,0),lyrebird=(lyrebird,0))
if __name__=='__main__':
    from out import write; import traceback
    for n in sys.argv[2:] or ALL:
        for q,end in ((1,''),(0,'-lite')):
            try:
                fn,h,*on=ALL[n]; b=folk((on or [n])[0],'lite' if end else 'full',h); K=Kit(b,q); K.bone='skin'; K.name=n; fn(K); bind(K); write(K,f'{sys.argv[1]}/{n}-wear{end}',dict(coat=(1.,1.,1.),ears=[EARS['turn'],EARS['out'],EARS['down']] if h else 0)); print(n+end,sum(len(p['F']) for p in K.parts))
            except Exception: print('FAILED',n,end); traceback.print_exc(limit=-4)
