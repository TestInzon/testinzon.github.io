"""sets.py OUTDIR [samples] [place ...] : the table, what lies on it, the stools and the lamp of every place, and what moves in it.
Lit by the game's own lamps, so a file holds colour and the soft shade in the corners. Table tops at y=.20, stools at y=-.42, the lamp's light at y .1 to .5."""
from props import *
import props as PR
from land import rock
R0=2.1; T_=.212
def top(cols,rim,inlay=None,brass=None,n=9,rings=False,lip=.085):
    pc=Piece()
    if rings: # one slice of a great old tree
        V,F=lathe([(0,.07),(R0,.07),(R0,.19),(R0-.03,.20)]+[(r,.20) for r in np.linspace(R0-.06,.05,22)]+[(0,.20)],52,(1,)); a,b,c=[hexc(q) for q in cols[:3]]
        def col(V): x,z=V[:,0],V[:,2]; r=np.hypot(x+.12,z-.08)+.05*noise(np.arctan2(z,x)*3,r_:=np.hypot(x,z)*2); k=(np.sin(r*33+2.2*np.sin(r*5))*.5+.5)[:,None]; o=a*(1-k)+b*k; e=smooth(1.75,2.05,np.hypot(x,z))[:,None]; return o*(1-e)+c*e
        pc.add((V,F),col,var=0); 
        for k in range(40): a_=k/40*TAU; pc.add(rock(k),['#5a4030','#6b4c38','#4e382a'][k%3],M((math.cos(a_)*(R0+.015),.115,math.sin(a_)*(R0+.015)),(0,-a_+HP,0),(.32,.17,.13)),var=.12)
        for a_ in (.7,2.9,4.6): L=.9+.3*R(a_); pc.add(([(math.cos(a_)*(R0-.06)+s*math.sin(a_)*.018,.2015,math.sin(a_)*(R0-.06)-s*math.cos(a_)*.018) for s in (1,-1)]+[(math.cos(a_)*(R0-L),.2015,math.sin(a_)*(R0-L))],[(0,1,2)] if False else [(0,2,1),(0,1,2)]),'#8a6238',var=0)
        return pc
    w=2*R0/n
    for i in range(n):
        x0,x1=-R0+i*w+.005,-R0+(i+1)*w-.005; h=lambda x:math.sqrt(max(0,R0*R0-x*x)); xs=np.linspace(x0,x1,5); o=[(x,-h(x)) for x in xs]+[(x,h(x)) for x in xs[::-1]]; o=[p for k,p in enumerate(o) if math.hypot(p[0]-o[k-1][0],p[1]-o[k-1][1])>.01]; V,F=slab(o,.13,.010); pc.add((V,F),cols[i%len(cols)],M((0,.135,0),(-HP,0,0)),var=.07)
        for k in range(3): x=x0+(x1-x0)*(.25+.25*k); L=h(x)*.7; z=(R(i*5+k)-.5)*L; pc.add(([(x-.005,.2012,z-L*.45),(x+.005,.2012,z-L*.45),(x+.003,.2012,z+L*.45),(x-.003,.2012,z+L*.45)],[(0,3,2),(0,2,1)]),'#'+''.join('%02x'%int(int(cols[0][q:q+2],16)*.78) for q in (1,3,5)),var=0)
    pc.add(ring(R0,lip,64,8),rim,M((0,.13,0)))
    pc.add(lathe([(0,.072),(R0,.072)],40),cols[0],var=0) # and boards under it
    if inlay: V,F=lathe([(R0*.80,.2025),(0,.2025)],56); pc.add((V,F),inlay,var=0); pc.add(ring(R0*.80,.012,56,4),brass or '#d9a441',M((0,.203,0))); pc.add(ring(R0*.745,.005,56,3),brass or '#d9a441',M((0,.204,0)))
    if brass: 
        for k in range(24): a=k*TAU/24; pc.add(ball(.022,6,4),brass,M((math.cos(a)*(R0+lip-.004),.13,math.sin(a)*(R0+lip-.004))))
    return pc
def foot(kind,c,c2=None):
    pc=Piece()
    if kind=='stump': pc.add(lathe([(1.05,-1.93),(.78,-1.6),(.6,-1),(.55,-.4),(.62,.07)],14),lambda V:hexc(c)*(1+.22*np.sin(np.arctan2(V[:,2],V[:,0])*11))[:,None],var=0); [pc.add(tube([(math.cos(a)*.6,-1.35,math.sin(a)*.6),(math.cos(a)*1.05,-1.75,math.sin(a)*1.05),(math.cos(a+.1)*1.45,-1.93,math.sin(a+.1)*1.45)],.20,7,.07),c) for a in np.arange(5)*TAU/5+.3]
    if kind=='turned':
        pc.add(lathe([(0,-1.42),(.34,-1.42),(.34,-1.22),(.24,-1.1),(.2,-.98),(.36,-.72),(.33,-.52),(.24,-.28),(.4,-.06),(.66,.06)],18),c)
        for k in range(4): a=k*HP+PI/4; f=lambda r,y:(math.cos(a)*r,y,math.sin(a)*r); pc.add(tube([f(.18,-1.22),f(.52,-1.34),f(.82,-1.62),f(1.06,-1.80)],.15,8,.085),c); pc.add(ball(.13,9,6),c2 or c,M(f(1.10,-1.79)))
        for y,r in ((-.52,.335),(-1.12,.27)): pc.add(ring(r,.028,18,5),c2 or c,M((0,y,0)))
    if kind=='steel':
        pc.add(lathe([(0,-1.9),(.84,-1.9),(.8,-1.84),(.22,-1.72),(.13,-1.5),(.13,-.4),(.16,-.1),(.5,.07)],18,(2,)),c)
        for k in range(8): a=k*TAU/8; pc.add(ball(.045,6,4),c2 or c,M((math.cos(a)*.62,-1.80,math.sin(a)*.62))); 
        for k in range(4): a=k*HP; pc.add(slab([(0,0),(.55,0),(0,-.55)],.05,.01),c,M((0,0,0),(0,a,0)) @ M((.12,.05,0)))
    return pc
def stool_(kind,c,c2,c3=None):
    pc=Piece()
    if kind=='log':
        pc.add(lathe([(.36,-1.9),(.33,-1.2),(.35,-.6),(.37,-.45),(.34,-.42)],14),lambda V:hexc(c)*(1+.20*np.sin(np.arctan2(V[:,2],V[:,0])*9))[:,None],var=0); V,F=lathe([(.345,-.42)]+[(r,-.42) for r in np.linspace(.32,.03,9)]+[(0,-.42)],14); a,b=hexc(c2),hexc(c3); pc.add((V,F),lambda V:(lambda k:a*(1-k)+b*k)((np.sin(np.hypot(V[:,0],V[:,2])*60)*.5+.5)[:,None]),var=0)
        for k in range(3): a=k*2.1; pc.add(rock(k),c,M((math.cos(a)*.34,-1.86,math.sin(a)*.34),(0,a,0),(.42,.25,.36)))
        return pc
    if kind=='cushion':
        pc.add(lathe([(0,-.60),(.40,-.60),(.45,-.565),(.45,-.53),(.40,-.51),(0,-.51)],22),c); pc.add(lathe([(.40,-.52),(.455,-.485),(.43,-.44),(.30,-.422),(0,-.42)],22),c2); pc.add(ring(.445,.016,24,4),c3 or c,M((0,-.51,0))); [pc.add(ball(.017,5,3),c3 or c,M((math.cos(q)*.447,-.535,math.sin(q)*.447))) for q in np.arange(18)*TAU/18]
        for k in range(4): a=k*HP+PI/4; C,s=math.cos(a),math.sin(a); prof=[(.055,0),(.045,.25),(.065,.45),(.04,.62),(.055,1.0),(.05,1.30)]; pc.add(lathe(prof,8),c,M((C*.31,-1.9,s*.31),(0,0,0))); b=a+HP; pc.add(tube([(C*.31,-1.42+.08*(k%2),s*.31),(math.cos(b)*.31,-1.42+.08*(k%2),math.sin(b)*.31)],.024,6),c)
        return pc
    if kind=='steel':
        pc.add(lathe([(0,-.52),(.40,-.52),(.44,-.49),(.44,-.45),(.40,-.42),(0,-.42)],22),c2); pc.add(ring(.40,.012,22,4),c3,M((0,-.422,0)))
        for k in range(4): a=k*HP+PI/4; C,s=math.cos(a),math.sin(a); pc.add(tube([(C*.26,-.52,s*.26),(C*.33,-1.2,s*.33),(C*.41,-1.9,s*.41)],.036,7),c); pc.add(ball(.05,6,4),c3,M((C*.41,-1.87,s*.41)))
        pc.add(ring(.335,.022,20,5),c,M((0,-1.32,0))); return pc
def mug(c,fill,rim='#ffffff',k=1.,marsh=False):
    pc=Piece(); pc.add(lathe([(0,0),(.085,0),(.10,.02),(.10,.17),(.106,.185),(.096,.185),(.088,.15)],16),c,M(scl=k)); pc.add(lathe([(.09,.150),(0,.150)],14),fill,M(scl=k),var=0); pc.add(tube([(math.cos(a)*.055-.10,.095+math.sin(a)*.055,0) for a in np.linspace(HP*.9,HP*3.1,8)],.015,6),c,M(scl=k)); pc.add(ring(.101,.006,16,3),rim,M((0,.045*k,0),(0,0,0),k))
    if marsh: [pc.add(box(.045,.035,.045,.012),'#fff8ee',M((x*k,.158*k,z*k),(0,x*30,.2),k)) for x,z in ((.03,.02),(-.035,.03),(0,-.04))]
    return pc
def compass():
    pc=Piece(); pc.add(lathe([(0,0),(.155,0),(.175,.02),(.175,.05),(.155,.062),(.148,.05)],26),'#d9a441'); pc.add(lathe([(.150,.048),(0,.048)],24),'#fbf6e6',var=0); pc.add(ring(.045,.012,12,4),'#d9a441',M((0,.03,-.215)))
    for s,c in ((1,'#d8503c'),(-1,'#46618c')): pc.add(([(-.018,.054,0),(.018,.054,0),(0,.054,s*.12)],[(0,2,1),(0,1,2)]),c,M((0,0,0),(0,.6,0)),var=0)
    pc.add(ball(.014,6,4),'#d9a441',M((0,.054,0))); [pc.add(plain(.010,.004,.026),'#6b5a40',M((0,.05,0),(0,k*TAU/8,0)) @ M((0,0,.13)),var=0) for k in range(8)]; return pc
def acorn():
    pc=Piece(); pc.add(ball(1,9,7),'#c98a44',M((0,.05,0),(0,0,1.25),(.05,.07,.05))); pc.add(ball(1,9,5),'#7a5230',M((-.036,.058,0),(0,0,1.25),(.055,.036,.055))); pc.add(tube([(-.06,.065,0),(-.10,.085,.01)],.008,4),'#5b3a24'); return pc
def storm(c='#b03a30',c2='#7f2620'): # a storm lantern
    pc=Piece(); pc.add(lathe([(0,-.20),(.30,-.20),(.35,-.15),(.34,-.02),(.24,.04),(.19,.04)],20,(1,)),c); pc.add(ring(.345,.018,22,4),c2,M((0,-.10,0))); pc.add(lathe([(.20,.60),(.27,.64),(.22,.74),(.13,.78),(.13,.90),(.17,.93),(.06,1.0),(0,1.0)],18,(3,4)),c); pc.add(lathe([(0,.60),(.20,.60)],14),c2)
    for s in (1,-1): pc.add(tube([(s*.30,-.08,0),(s*.40,.02,0),(s*.41,.4,0),(s*.36,.70,0),(s*.20,.80,0)],.026,7),c2)
    pc.add(tube([(math.cos(a)*.33,.78+math.sin(a)*.62,0) for a in np.linspace(.15,PI-.15,12)],.014,5),c2); [pc.add(tube([(math.cos(a+q)*(.235 if q==0 else .235),y0,math.sin(a+q)*.235) for y0,q in ((.06,0),(.32,.0),(.58,0))],.010,4),c2) for a in np.arange(6)*TAU/6]; pc.add(ring(.243,.010,18,3),c2,M((0,.32,0))); return pc
def glassflame(r=.205,h=.55,y=.05):
    pc=Piece(); pc.add(lathe([(r*.86,y),(r*1.06,y+h*.38),(r*.92,y+h*.8),(r*.78,y+h)],14),'#ffe0a0',var=0); pc.add(lathe([(0,y+.02),(.07,y+.08),(.095,y+.18),(.045,y+.34),(0,y+.46)],10),'#fffbe6',var=0); return pc
def pot():
    pc=Piece(); pc.add(lathe([(0,0),(.17,.01),(.28,.10),(.30,.22),(.265,.34),(.285,.36),(.255,.36),(.25,.30)],18),'#35303c'); pc.add(lathe([(.25,.31),(0,.31)],16),'#c9803c',var=0); [pc.add(ball(.05,6,4),c,M((x,.315,z))) for x,z,c in ((.08,.05,'#e8733a'),(-.10,.02,'#8fbf4a'),(.0,-.11,'#f0d080'),(-.02,.12,'#e8733a'))]
    pc.add(tube([(math.cos(a)*.285,.34+math.sin(a)*.33,0) for a in np.linspace(0,PI,14)],.014,5),'#26222c'); pc.add(tube([(0,.67,0),(0,.80,0),(.03,.86,0),(-.01,.92,0)],.012,4),'#26222c'); return pc
def canoe():
    pc=Piece(); f=lambda k:grid(18,8,lambda u,v:(lambda s,w:((u-.5)*3.7,.40+.34*abs(2*u-1)**3.2-(.42*k)*math.sin(v*PI)**.8*w**.35,math.cos(v*PI)*.43*k*w))(0,max(.015,1-abs(2*u-1)**2.6))); V,F=f(1.); pc.add((V,F),'#b5453a',var=0); V,F=f(.93); pc.add((V,F[:,::-1]),'#c99a63',var=0)
    for s in (1,-1): e=[((u-.5)*3.7,.41+.34*abs(2*u-1)**3.2,s*.435*max(.015,1-abs(2*u-1)**2.6)) for u in np.linspace(0,1,17)]; pc.add(tube(e,.022,5),'#e9d2a0')
    for x in (-.75,.0,.75): pc.add(box(.20,.035,.80 if x==0 else .72,.01),'#c99a63',M((x,.38,0)))
    for x in (-1.1,1.1): pc.add(ring(.10,.02,10,4),'#e9d2a0',M((x,.44,.02),(HP,0,0),(1,1,.3)),opt=0); return pc
    return pc
def paddle(): pc=Piece(); pc.add(tube([(0,.80,0),(0,-.62,0)],.024,6),'#d9b07a'); pc.add(box(.05,.05,.20,.02),'#d9b07a',M((0,.80,0))); pc.add(slab([(-.04,.10),(-.10,-.05),(-.10,-.42),(0,-.52),(.10,-.42),(.10,-.05),(.04,.10)],.03,.01),'#e8b04a',M((0,-.66,0),(0,HP,0))); return pc
def fish(): pc=Piece(); pc.add(ball(1,12,8),lambda V:np.where((V[:,1]<-.02)[:,None],hexc('#e9f1f2'),hexc('#7fb0c8')),M((0,0,0),(0,0,0),(.34,.14,.085)),var=0); pc.add(([(-.30,0,0),(-.52,.15,0),(-.46,0,0),(-.52,-.15,0)],[(0,1,2),(0,2,3),(0,2,1),(0,3,2)]),'#5f93b0'); pc.add(([(.02,.12,0),(-.14,.24,0),(-.18,.10,0)],[(0,1,2),(0,2,1)]),'#5f93b0'); [pc.add(ball(.022,6,4),'#17121c',M((.24,.03,s*.062))) for s in (1,-1)]; return pc
def bush(): 
    pc=Piece(); V,F=blob([((math.cos(k*2.4)*.72*(k>0),.45+.42*R(k+2)+(.25 if k<3 else 0),math.sin(k*2.4)*.45*(k>0)),.46+.16*R(k)) for k in range(11)],.09,900,1,.16,2); pc.add((V,F),leafcol('#467f4c',1.3),var=0); [pc.add(ball(.05,6,4),'#d8503c',M(tuple(p))) for p in V[::61]]; return pc
def eyepair():
    pc=Piece()
    for s in (1,-1): pc.add(ball(1,12,8),'#fffbe6',M((.15*s,0,0),(0,0,0),(.12,.14,.05)),var=0); pc.add(ball(1,9,6),'#17121c',M((.15*s,0,.045),(0,0,0),(.058,.066,.02)),var=0); pc.add(ball(.016,5,3),'#ffffff',M((.15*s+.022,.03,.066)),var=0)
    return pc
def marsh(c='#fffaf2'): pc=Piece(); pc.add(tube([(0,0,0),(.6,.06,-.05),(1.1,.10,-.12)],.017,5,.011),'#8a6a48'); pc.add(lathe([(0,-.07),(.055,-.07),(.065,-.04),(.065,.04),(.055,.07),(0,.07)],10),c,M((1.13,.10,-.125),(0,0,-HP))); return pc
def washing(i):
    pc=Piece(); c=['#ffd76a','#d8503c','#9fd08a','#7fb0d8','#ff9db5'][i]
    if i%2: # a towel, with stripes
        for k in range(5): pc.add(grid(3,1,lambda u,v:(.03*math.sin(u*6+k),-.02-(k+v)*.19,(u-.5)*.62)),c if k%2==0 else '#fff6e4',var=0); pc.add((lambda g:(g[0],g[1][:,::-1]))(grid(3,1,lambda u,v:(.03*math.sin(u*6+k)-.004,-.02-(k+v)*.19,(u-.5)*.62))),c if k%2==0 else '#fff6e4',var=0)
    else: pc.add(tube([(0,0,0),(0,-.20,0),(0,-.29,.03),(0,-.305,.11)],.050,8,.042),c); pc.add(ring(.052,.010,10,4),'#ffffff',M((0,-.035,0))); pc.add(ball(.043,8,5),'#ffffff',M((0,-.305,.115)))
    for s in ((.22,-.22) if i%2 else (0,)): pc.add(box(.03,.12,.025,.008),'#c99a63',M((0,.02,s)))
    return pc
SETS={}
def camp_():
    W=World(True); W['table'].put(top(['#d8a868','#c08d50','#8a5f3a'],'',rings=True)).put(foot('stump','#5e4332')); W['stool'].put(stool_('log','#6b4c38','#d8b078','#b88950')); W['compass'].put(compass()); W['mug'].put(mug('#4f7e8a','#7a4326','#f3ead6',1.2)); W['acorn'].put(acorn()); W['lantern'].put(storm()); W['flame'].put(glassflame())
    W['pot'].put(pot()); W['canoe'].put(canoe()); W['paddle'].put(paddle()); W['fish'].put(fish()); W['bush'].put(bush()); W['eyes'].put(eyepair()); W['marsh'].put(marsh()); W['toast'].put(marsh('#d9a05a')); [W['wash%d'%i].put(washing(i)) for i in range(5)]; return W
SETS['camp']=camp_
def car(): # white paint that takes any colour; glass, wheels and lamps beside it. Drives towards +x
    b=Piece(); t=Piece(); prof=[(-1.36,.34),(-1.38,.62),(-1.28,.86),(-.86,.92),(-.52,1.30),(.34,1.32),(.72,.94),(1.24,.84),(1.38,.64),(1.36,.34)]; n=len(prof)
    for s in (1,-1):
        V=[(x,y,s*(.64 if y<1. else .52)) for x,y in prof]; F=tri(np.array(prof)); b.add((V,F if s>0 else [f[::-1] for f in F]),'#ffffff',var=0)
        t.add(([(-.76,.95,s*.632),(-.50,1.24,s*.545),(-.08,1.25,s*.545),(-.08,.95,s*.632),(-.02,.95,s*.632),(-.02,1.25,s*.545),(.31,1.25,s*.545),(.60,.95,s*.632)],[f if s>0 else f[::-1] for f in ((0,3,2),(0,2,1),(4,7,6),(4,6,5))]),'#27324a',var=0)
        for x in (.86,-.86): t.add(cyl(.30,.30,.20,14),'#1b1822',M((x,.30,s*.64-(.10 if s>0 else -.10)+(-.10 if s<0 else -.10)),(HP,0,0))); t.add(cyl(.15,.15,.03,9),'#c9ced8',M((x,.30,s*.655-(0 if s>0 else .03)),(HP,0,0))) 
        t.add(ball(1,7,5),'#fff6cf',M((1.37,.66,s*.44),(0,0,0),(.05,.10,.14)),var=0); t.add(ball(1,7,5),'#e8403a',M((-1.37,.68,s*.46),(0,0,0),(.04,.09,.14)),var=0)
    q=lambda i: ([(prof[i][0],prof[i][1],-w(i)),(prof[i+1][0],prof[i+1][1],-w(i+1)),(prof[i+1][0],prof[i+1][1],w(i+1)),(prof[i][0],prof[i][1],w(i))],[(0,3,2),(0,2,1)]); w=lambda i:.64 if prof[i][1]<1. else .52
    for i in range(n-1): b.add(q(i),'#ffffff',var=0)
    for i,k in ((3,1),(5,1)): V=np.array(q(i)[0]); c=V.mean(0); N=np.cross(V[1]-V[0],V[3]-V[0]); N/=-np.linalg.norm(N); V=c+(V-c)*[.80,.80,.86]+N*(.012 if (N@[0,1,0])>0 else -.012); t.add((V,[(0,3,2),(0,2,1)]),'#27324a',var=0)
    b.add(plain(2.78,.10,1.34),'#8a8f9a',M((0,.36,0))); t.add(plain(.04,.12,.5),'#26262e',M((1.40,.48,0))); return b,t
def bus():
    p=Piece(); p.add(box(6.4,1.75,1.75,.16),'#3f8ac0',M((0,1.95,0))); p.add(box(6.42,.65,1.77,.06),'#f3f1ea',M((0,.85,0))); p.add(box(5.8,.14,1.5,.05),'#dfe4ea',M((0,2.86,0)))
    for s in (1,-1):
        for x in (2.1,-2.0): p.add(cyl(.40,.40,.22,14),'#1b1822',M((x,.40,s*.80-.11),(HP,0,0))); p.add(cyl(.2,.2,.24,9),'#c9ced8',M((x,.40,s*.80-.12),(HP,0,0)))
    return p
def buswin():
    p=Piece()
    for s in (1,-1): [p.add(quad(.86,.72,.885),'#ffe6a8',M((0,0,0),(0,0 if s>0 else PI,0)) @ M((-2.55+i*1.0,2.12,0)),var=0) for i in range(6)]
    p.add(quad(1.4,.95,3.215),'#dbeaff',M((0,0,0),(0,HP,0)) @ M((0,2.05,0)),var=0); [p.add(ball(1,7,5),c,M((x,.85,z),(0,0,0),(.04,.12,.14)),var=0) for x,c in ((3.21,'#fff6cf'),(-3.21,'#ff4a4a')) for z in (.6,-.6)]; return p
def traincar(front):
    p=Piece(); p.add(box(10,2.5,2.3,.24),'#c3cad6',M((0,2.15,0))); p.add(box(10.02,.36,2.34,.05),'#f2b632',M((0,1.0,0))); p.add(box(9.4,.2,1.9,.08),'#939aa8',M((0,3.46,0))); p.add(plain(9.0,.5,1.7),'#3a3d4a',M((0,.62,0)))
    for x in (-3.4,-2.4,2.4,3.4):
        for z in (.9,-.9): p.add(cyl(.36,.36,.2,10),'#26262f',M((x,.36,z-.1),(HP,0,0)))
    for s in (1,-1): [p.add(plain(.95,1.95,.03),'#aab2c0',M((x,2.0,s*1.16))) for x in (-2.95,2.4)]
    if front: p.add(box(.7,2.3,2.2,.28),'#f2b632',M((5.0,2.0,0)))
    return p
def trainwin(front):
    p=Piece()
    for s in (1,-1):
        for i in range(7): p.add(quad(1.0,.72,1.175),'#ffe6a8' if i%3 else '#ffd98a',M((0,0,0),(0,0 if s>0 else PI,0)) @ M((-4.0+i*1.33,2.5,0)),var=0)
    if front: p.add(quad(1.7,.9,5.36),'#e6f0ff',M((0,0,0),(0,HP,0)) @ M((0,2.55,0)),var=0); [p.add(ball(1,7,5),'#fff6cf',M((5.35,1.35,z),(0,0,0),(.05,.16,.16)),var=0) for z in (.75,-.75)]
    return p
def ferry(): # green and cream, two decks; sails to +x, its water line at y=0
    p=Piece(); L=5.4; hull=lambda k,y0,y1:grid(20,4,lambda u,v:(lambda s,w:(s*L*(1+.03*v),y0+(y1-y0)*v+.22*abs(s)**3*v,w*(.72+.28*v)*k))(2*u-1,1.55*(1-abs(2*u-1)**2.6)))
    V,F=hull(1,-.5,.95); p.add((V,F),'#2f6b4a',var=0); V,F=hull(-1,-.5,.95); p.add((V,F[:,::-1]),'#2f6b4a',var=0); V,F=grid(20,2,lambda u,v:(lambda s,w:(s*L*1.03,.93+.22*abs(s)**3,w*(1-2*v)))(2*u-1,1.55*(1-abs(2*u-1)**2.6))); p.add((V,F[:,::-1]) if normals(V,F)[len(V)//2][1]<0 else (V,F),'#c99a63',var=0)
    for k in (1,-1): p.add(tube([((2*u-1)*L*1.03,.98+.22*abs(2*u-1)**3,k*1.55*(1-abs(2*u-1)**2.6)) for u in np.linspace(0,1,15)],.07,5),'#f0b93a')
    p.add(box(8.0,1.15,2.3,.22),'#f3ead0',M((0,1.52,0))); p.add(box(8.7,.10,2.7,.04),'#2f6b4a',M((0,2.14,0))); p.add(box(6.2,1.05,2.0,.2),'#f3ead0',M((0,2.70,0))); p.add(box(7.0,.10,2.4,.04),'#2f6b4a',M((0,3.27,0))); p.add(box(1.4,.85,1.5,.14),'#f3ead0',M((1.5,3.72,0))); p.add(box(1.7,.08,1.8,.03),'#2f6b4a',M((1.5,4.17,0))); p.add(cyl(.40,.34,1.15,12),'#f0b93a',M((-1.0,3.3,0))); p.add(cyl(.36,.355,.22,12),'#26303c',M((-1.0,4.30,0)))
    p.add(tube([(1.5,4.2,0),(1.5,5.6,0)],.04,5),'#5b3a24'); p.add(tube([(-5.1,1.1,0),(-5.3,2.3,0)],.03,4),'#5b3a24')
    for s in (1,-1): p.add(tube([(-4.3,2.45,s*1.28),(4.3,2.45,s*1.28)],.025,4),'#ffffff'); [p.add(tube([(x,2.18,s*1.28),(x,2.45,s*1.28)],.018,3),'#ffffff') for x in np.arange(-4.3,4.4,.86)]; [p.add(ring(.18,.055,10,5),'#ffffff' if i%2 else '#d8503c',M((-3.2+i*2.2,1.75,s*1.20),(HP,0,0))) for i in range(4)]
    return p
def ferrywin():
    p=Piece()
    for s in (1,-1):
        m=M((0,0,0),(0,0 if s>0 else PI,0)); [p.add(quad(.58,.50,1.17),'#ffd98a',m @ M((-3.4+i*.85,1.62,0)),var=0) for i in range(9)]; [p.add(quad(.58,.46,1.02),'#ffe6a8',m @ M((-2.6+i*.87,2.78,0)),var=0) for i in range(7)]; p.add(quad(1.1,.42,.77),'#fff0c8',m @ M((s*1.5,3.80,0)),var=0)
    p.add(quad(1.2,.42,.72),'#fff0c8',M((1.5,0,0),(0,HP,0)) @ M((0,3.80,0)),var=0); return p
def sail(c):
    p=Piece(); L=2.3
    for k in (1,-1): V,F=grid(14,4,lambda u,v:(lambda s,w:(s*L*(1+.04*v),-.3+.75*v+.12*abs(s)**3*v,w*(.6+.4*v)*k))(2*u-1,.72*(1-abs(2*u-1)**2.4))); p.add((V,F if k>0 else F[:,::-1]),'#f3f1ea',var=0)
    V,F=grid(14,2,lambda u,v:(lambda s,w:(s*L*1.03,.43+.12*abs(s)**3,w*(1-2*v)))(2*u-1,.70*(1-abs(2*u-1)**2.4))); p.add((V,F[:,::-1]) if normals(V,F)[len(V)//2][1]<0 else (V,F),'#c99a63',var=0); p.add(tube([(.15,.4,0),(.15,6.3,0)],.05,6,.03),'#8a5a34'); p.add(tube([(.15,.95,0),(-1.9,.95,0)],.035,5),'#8a5a34')
    for a,b,c_,cc in (((.10,1.0),(-1.85,1.0),(.10,6.1),'#fff6e4'),((.24,.75),(2.15,.75),(.20,5.6),c)):
        g=grid(5,8,lambda u,v:(lambda x,y:(x,y,.34*math.sin(u*PI)*math.sin(min(1,v*1.2)*PI)*(1-v)))(a[0]+(b[0]-a[0])*u*(1-v)+(c_[0]-a[0])*v,a[1]+(c_[1]-a[1])*v)); p.add(g,cc,var=0); p.add((g[0]-[0,0,.012],g[1][:,::-1]),cc,var=0)
    return p
def gull():
    p=Piece(); h=Piece(); V,F=blob([((-.10,.20,0),(.18,.13,.13)),((.08,.23,0),(.16,.135,.13)),((.17,.30,0),(.09,.10,.09))],.025,300); p.add((V,F),'#f7f8fb',var=0)
    for s in (1,-1): p.add(ball(1,10,7),'#a9b4c4',M((-.10,.24,s*.095),(0,s*.06,-.12),(.24,.095,.05)),var=0); p.add(ball(1,7,5),'#3a4152',M((-.32,.22,s*.05),(0,0,-.12),(.10,.03,.03))); p.add(tube([(.02,.10,s*.055),(.02,-.035,s*.055),(.09,-.045,s*.06)],.012,4),'#e07a3a')
    p.add(ball(1,7,5),'#ffffff',M((-.33,.19,0),(0,0,.1),(.12,.03,.07))); h.add(ball(1,12,9),'#fbfcfe',M((0,0,0),(0,0,0),(.115,.105,.10)),var=0); h.add(tube([(.09,-.01,0),(.17,-.022,0),(.215,-.05,0)],.030,6,.010),'#e8903a'); h.add(ball(.012,4,3),'#c8402a',M((.185,-.045,0)))
    for s in (1,-1): h.add(ball(1,7,5),'#17121c',M((.066,.028,s*.078),(0,0,0),(.018,.021,.012)),var=0); h.add(ball(.006,4,3),'#ffffff',M((.076,.037,s*.088)),var=0)
    return p,h
def fishchips(): # an open paper tray: chips in a heap, a battered fish, lemon, a tub of sauce
    p=Piece(); n=40; sq=lambda t:1/((abs(math.cos(t))**5+abs(math.sin(t))**5)**.2)
    for lay,c in ((0,'#fffaf0'),(1,'#f3ead6')):
        V=[];F=[]
        for i in range(n):
            t=TAU*i/n; k=.016*math.sin(t*7+1)+.01*math.sin(t*13); V+=[(math.cos(t)*sq(t)*.56,.012,math.sin(t)*sq(t)*.38),(math.cos(t)*sq(t)*(.66+k),.155+k,math.sin(t)*sq(t)*(.48+k))]
        for i in range(n): a,b=i*2,(i+1)%n*2; F+=[(a,a+1,b),(b,a+1,b+1)]
        p.add((np.array(V)-[0,0,0],F if lay==0 else [f[::-1] for f in F]),c,var=0)
    p.add(lathe([(.52,.014),(0,.014)],24),'#efe6d0',M(scl=(1.05,1,.72)))
    rot=lambda *a:M((0,0,0),a)[:3,:3]
    for i in range(38):
        back=i<32; l=i//16 if back else 0; u=i%16; x=-.49+u*.066+(R(i+11)-.5)*.08 if back else -.5+(i-32)*.07; z=-.27+(u%3)*.1+l*.02 if back else .21+(i%3)*.08; end=back and i%4==0
        p.add(box(.30+.12*R(i),.078,.082,.012),['#f4c64c','#e4ab34','#f8d66c','#d89a30','#eebb42'][i%5],M((x,.075+l*.075+(.03 if end else 0),z),(0,(R(i+5)-.5)*2.4,((1 if R(i+31)>.5 else -1)*(.3+.25*R(i+41))) if end else (R(i+31)-.5)*.4)))
    V,F=blob([((-.22,0,0),(.17,.10,.13)),((0,.01,0),(.22,.125,.175)),((.24,0,0),(.17,.09,.12)),((.42,0,0),(.09,.06,.06)),((.55,.01,.09),(.12,.045,.05)),((.55,.01,-.09),(.12,.045,.05))],.022,1500,2,.030,3); a,b,c=[hexc(q) for q in ('#b06a20','#e29a38','#f2bc62')]
    def crust(V): k=(noise(V[:,0]*26,V[:,2]*26+V[:,1]*19)*.5+.5)[:,None]; u=smooth(-.05,.10,V[:,1])[:,None]; o=a*(1-u)+b*u; return o*(1-.35*k*k)+c*.35*k*k
    p.add((V,F),crust,M((.04,.20,.19),(.22,.12,.03)),var=0)
    w=Piece(); V=[(math.cos(t)*.13,math.sin(t)*.13,z) for z in (-.042,.042) for t in np.linspace(0,PI,9)]; w.add((V,[(k,k+9,k+1) for k in range(8)]+[(k+1,k+9,k+10) for k in range(8)] if False else [(k,k+1,k+9) for k in range(8)]+[(k+1,k+10,k+9) for k in range(8)]),'#ffd42a',var=0)
    for z,s in ((.043,1),(-.043,-1)):
        w.add(([(0,0,z)]+[(math.cos(t)*.13,math.sin(t)*.13,z) for t in np.linspace(0,PI,9)],[(0,k+1,k+2) if s>0 else (0,k+2,k+1) for k in range(8)]),'#fff3a8',var=0)
        for k in range(5): t0,t1=PI*k/5+.07,PI*(k+1)/5-.07; f=lambda r,t:(math.cos(t)*r,math.sin(t)*r,z+.002*s); w.add(([f(.025,(t0+t1)/2),f(.105,t0),f(.105,t1)],[(0,1,2) if s>0 else (0,2,1)]),'#ffdf4a',var=0)
    p.put(w,M((-.33,.14,.40),(-.35,.5,.12)))
    p.add(lathe([(0,0),(.10,0),(.13,.10),(.118,.10),(.112,.078)],16),'#f6f7fa',M((.12,0,.72))); p.add(lathe([(.113,.080),(.06,.098),(0,.10)],14),'#fffdf2',M((.12,0,.72)),var=0); [p.add(ball(.012,4,3),'#6f9a4a',M((.12+.055*math.cos(i*2.4),.095,.72+.055*math.sin(i*2.4)))) for i in range(6)]; return p
def bottle(): p=Piece(); p.add(lathe([(0,0),(.082,0),(.092,.02),(.092,.17),(.075,.215),(.036,.27),(.034,.315)],14),'#ffe89a'); p.add(ring(.093,.006,14,3),'#d8b83a',M((0,.05,0))); p.add(lathe([(.0935,.075),(.0935,.145)],14),'#fff8e8'); p.add(lathe([(.040,.305),(.042,.335),(.03,.345),(0,.345)],10),'#d8503c'); p.add(ball(1,7,5),'#ffd42a',M((0,.11,.092),(0,0,0),(.032,.026,.008))); return p
def binoc():
    p=Piece()
    for k in (.10,-.10): p.add(lathe([(0,0),(.095,0),(.10,.02),(.092,.12),(.066,.17),(.066,.25),(.074,.26),(.074,.285),(0,.285)],13),'#3d4a62',M((k,0,0))); p.add(ring(.096,.010,13,4),'#d9a441',M((k,.03,0))); p.add(lathe([(.055,.288),(0,.288)],10),'#9fd0e8',M((k,0,0)))
    p.add(box(.12,.10,.06,.015),'#2a3346',M((0,.13,0))); p.add(cyl(.024,.024,.10,8),'#d9a441',M((0,.17,0))); p.add(tube([(-.18,.12,0),(-.30,.03,.10),(-.20,.012,.26),(.05,.012,.30),(.26,.012,.22),(.30,.04,.06),(.18,.12,0)],.012,4),'#8a5a34'); return p
def shade_(): p=Piece(); p.add(lathe([(.74,-.03),(.76,-.01),(.74,.03),(.52,.19),(.30,.31),(.17,.44),(.13,.50),(0,.52)],24,(2,)),'#3f6f6f'); p.add(lathe([(.725,-.005),(.50,.16),(.28,.27),(0,.33)][::-1],22),'#fff3d6'); p.add(ring(.75,.022,26,5),'#d9a441',M((0,-.01,0))); p.add(cyl(.05,.07,.14,8),'#d9a441',M((0,.50,0))); p.add(tube([(0,.62,0),(0,1.05,0)],.026,6),'#36404e'); return p
def bridge_():
    W=World(True); W['table'].put(top(['#6f8f96','#64848c','#7a9aa0'],'#c9a24a',brass='#e0b850')).put(foot('steel','#4f5a6a','#c9a24a')); W['stool'].put(stool_('steel','#4f5a6a','#e2b13e','#f7dc8a')); W['fish'].put(fishchips()); W['bottle'].put(bottle()); W['binoc'].put(binoc()); W['lantern'].put(shade_()); tile=Piece(); [tile.add((lambda g:(g[0],g[1][:,::-1]))(grid(1,1,lambda u,v:(ix*1.5+.022+1.456*u,0,iz*1.52+.022+1.476*v))),['#9a96a0','#8f8b97','#a5a0a6','#918a8c'][int(R(ix*13+iz*7+5)*4)],M((-3,0,-3.04)),var=.05) for ix in range(4) for iz in range(4)]; tile.add((lambda g:(g[0]-[0,.012,0],g[1][:,::-1]))(grid(2,2,lambda u,v:(-3+6*u,0,-3.04+6.08*v))),'#5d5964',var=0); W['paving'].put(tile); W['flame'].add(lathe([(0,-.10),(.10,-.07),(.13,.02),(.09,.12),(.05,.18),(0,.19)],12),'#ffe7b0')
    a,b=car(); W['car'].put(a); W['cartrim'].put(b); W['bus'].put(bus()); W['buswin'].put(buswin()); W['train0'].put(traincar(1)); W['train1'].put(traincar(0)); W['trainwin0'].put(trainwin(1)); W['trainwin1'].put(trainwin(0)); W['ferry'].put(ferry()); W['ferrywin'].put(ferrywin()); [W['sail%d'%i].put(sail(c)) for i,c in enumerate(('#ffd98a','#f0a99a','#9fd0e0'))]; a,b=gull(); W['gull'].put(a); W['gullhead'].put(b); return W
SETS['bridge']=bridge_

def wreath(): # fir twigs, berries and cones round a thick candle
    p=Piece()
    for k in range(26):
        a=k/26*TAU; r=.30+.05*(k%3-1); x,z=math.cos(a)*r,math.sin(a)*r
        for j in (-1,0,1): b=a+1.25+j*.55; p.add(([(x-math.sin(b)*.022,.045+.02*(k%2),z+math.cos(b)*.022),(x+math.sin(b)*.022,.045+.02*(k%2),z-math.cos(b)*.022),(x+math.cos(b)*.17,.075+.03*R(k*3+j),z+math.sin(b)*.17)],[(0,1,2),(0,2,1)]),['#3f7a52','#35694a','#4b8a58'][(k+j)%3],var=.05)
    p.add(ring(.30,.045,26,6),'#35694a',M((0,.035,0)))
    for k in range(9): a=k/9*TAU+.2; [p.add(ball(.028,7,5),'#d8503c',M((math.cos(a+q)*(.31+q*.2),.10,math.sin(a+q)*(.31+q*.2)))) for q in (0,.13)]
    for k in range(3): a=k*2.1+.9; p.add(lathe([(0,0),(.05,.02),(.062,.06),(.04,.11),(0,.13)],9),'#7a5230',M((math.cos(a)*.31,.06,math.sin(a)*.31),(.5,a,0)))
    p.add(lathe([(0,0),(.105,0),(.105,.26),(.095,.275),(.05,.262),(0,.262)],18),'#f6ecd6'); p.add(tube([(0,.26,0),(.004,.30,0)],.007,4),'#3a2a20'); return p
def biscuits():
    p=Piece(); p.add(lathe([(0,.012),(.22,.012),(.31,.045),(.325,.045),(.24,0),(0,0)],26,(2,3)),'#f3ead6'); p.add(ring(.30,.007,28,3),'#2f6472',M((0,.044,0)))
    star=lambda r:[(math.cos(k*PI/5+HP)*(r if k%2==0 else r*.48),math.sin(k*PI/5+HP)*(r if k%2==0 else r*.48)) for k in range(10)]
    for i,(x,z,y,kind) in enumerate(((-.13,-.04,.03,0),(.10,-.10,.03,1),(.02,.14,.03,2),(-.03,.0,.062,1),(.15,.07,.058,0),(-.14,.12,.055,2))):
        T=M((x,y,z),(-HP+.12*(R(i)-.5),0,i*1.1)); c=['#c98a44','#b9763a','#d8a055'][i%3]
        if kind==0: p.add(slab(star(.115),.028,.007),c,T); p.add(slab(star(.07),.006,.002),'#fff8ee',T @ M((0,0,.017)),var=0)
        elif kind==1: p.add(slab([(math.cos(a)*.092,math.sin(a)*.092) for a in np.arange(14)*TAU/14],.03,.008),c,T); [p.add(ball(.014,5,3),'#4a2a1a',T @ M((math.cos(q*2.4)*.05*(q>0),math.sin(q*2.4)*.05,.017))) for q in range(6)]
        else: p.add(slab([(0,.12),(-.05,.03),(-.03,.03),(-.09,-.06),(.09,-.06),(.03,.03),(.05,.03)],.028,.006),c,T); [p.add(ball(.011,5,3),q,T @ M((x_,y_,.017))) for x_,y_,q in ((0,.05,'#d8503c'),(-.03,-.02,'#fff8ee'),(.035,-.03,'#ffd35c'))]
    return p
def wheel(): # a wagon wheel on chains, six little lanterns on it
    p=Piece(); p.add(ring(.98,.075,40,8),'#7b4c30',M((0,.42,0))); p.add(ring(1.062,.018,40,4),'#3a3440',M((0,.42,0),(0,0,0),(1,2.4,1))); p.add(lathe([(0,.28),(.15,.28),(.19,.34),(.19,.50),(.13,.58),(0,.58)],14),'#8a5a34'); p.add(ring(.195,.014,14,4),'#d9a441',M((0,.50,0)))
    for k in range(12): a=k/12*TAU; p.add(tube([(math.cos(a)*.15,.42,math.sin(a)*.15),(math.cos(a)*.95,.42,math.sin(a)*.95)],.034,6),'#9a6436')
    for k in range(6):
        a=k/6*TAU+.26; T=M((math.cos(a)*.98,0,math.sin(a)*.98)); p.add(lathe([(0,-.07),(.105,-.07),(.12,-.05),(.115,-.02),(.09,0)],10),'#2f2b38',T); p.add(lathe([(.10,.21),(.125,.215),(.06,.29),(.03,.33),(0,.33)],10),'#2f2b38',T); p.add(tube([(0,.32,0),(0,.36,0)],.012,4),'#2f2b38',T); [p.add(tube([(math.cos(q)*.098,-.01,math.sin(q)*.098),(math.cos(q)*.10,.215,math.sin(q)*.10)],.008,3),'#2f2b38',T) for q in np.arange(4)*HP+.4]
    for k in range(3): a=k/3*TAU+.5; p.add(tube([(math.cos(a)*.93,.49,math.sin(a)*.93),(0,1.85,0)],.013,4),'#3a3440')
    p.add(tube([(0,1.8,0),(0,4.4,0)],.022,5),'#3a3440'); p.add(ball(.05,7,5),'#d9a441',M((0,1.85,0)))
    for k in range(20): # fir round the wheel, with berries
        a=k/20*TAU; p.add(ball(1,6,4),['#3f7a52','#35694a','#4b8a58'][k%3],M((math.cos(a)*.98,.50+.02*(k%2),math.sin(a)*.98),(0,-a+HP,0),(.17,.05,.09)),var=.1); p.add(ball(.026,5,4),'#d8503c',M((math.cos(a+.1)*1.03,.55,math.sin(a+.1)*1.03))) if k%2 else 0
    return p
def wheelflames(): p=Piece(); [p.put(Piece([(V*[.52,.40,.52]+[math.cos(k/6*TAU+.26)*.98,-.03,math.sin(k/6*TAU+.26)*.98],F,c,o) for V,F,c,o in glassflame(.17,.52,.02)])) if False else [p.add((np.asarray(V)*[.50,.40,.50]+[math.cos(k/6*TAU+.26)*.98,-.03,math.sin(k/6*TAU+.26)*.98],F),c,**o) for V,F,c,o in glassflame(.17,.52,.02)] for k in range(6)]; return p
def kettle():
    p=Piece(); p.add(lathe([(0,0),(.20,.01),(.29,.10),(.30,.20),(.24,.32),(.13,.38),(0,.38)],20),'#4a4452'); p.add(ring(.295,.012,20,4),'#c98a4a',M((0,.16,0))); p.add(lathe([(.135,.375),(.12,.41),(.03,.43),(0,.43)],14),'#c98a4a'); p.add(ball(.035,7,5),'#c98a4a',M((0,.455,0))); p.add(tube([(.24,.14,0),(.38,.22,0),(.44,.36,0)],.05,7,.026),'#4a4452')
    p.add(tube([(math.cos(a)*.25,.30+math.sin(a)*.32,0) for a in np.linspace(.1,PI-.1,14)],.017,5),'#2f2b38'); p.add(tube([(0,.62,0),(.03,.68,0),(0,.74,0),(0,1.05,0)],.014,4),'#2f2b38'); return p
def rocker():
    p=Piece(); w1,w2='#8a5a34','#6b4226'
    for s in (.40,-.40):
        p.add(tube([(math.sin(a)*1.55,1.60-math.cos(a)*1.55,s) for a in np.linspace(-.62,.52,12)],.042,6),w2)
        for x in (.38,-.36): p.add(tube([(x,.09,s),(x*.94,.66,s)],.036,6),w1)
        p.add(tube([(-.38,.62,s),(-.52,1.25,s),(-.72,1.98,s)],.040,6),w1); p.add(tube([(-.52,1.08,s*1.06),(.02,1.10,s*1.12),(.46,1.06,s*1.06)],.036,6),w1); p.add(tube([(.38,.64,s),(.40,1.06,s*1.06)],.030,6),w1)
    p.add(box(.90,.08,.90,.03),w1,M((.02,.66,0))); [p.add(tube([(-.42,.72,z),(-.55,1.28,z),(-.70,1.88,z)],.022,5),w1) for z in (-.24,-.08,.08,.24)]; p.add(box(.07,.20,.92,.03),w2,M((-.715,1.96,0),(0,0,.26))); p.add(box(.78,.12,.80,.05),'#2f6472',M((.04,.75,0)))
    for i in range(7): V,F=grid(8,1,lambda u,v:(lambda q:(-.60-.12*q+(.05 if u<.5 else -.075),2.09-abs(u-.5)*2*(.95 if u<.5 else 1.1)+.02,(-.36+(i+v)*.103)))(1-abs(u-.5)*1.4)); c=['#b8483c','#efe6d2','#b8483c','#c9973f','#b8483c','#efe6d2','#b8483c'][i]; p.add((V,F),c,var=0); p.add((V,F[:,::-1]),c,var=0)
    return p
def cuckoo():
    p=Piece(); p.add(ball(1,11,8),'#e8b45a',M((0,0,.10),(-.15,0,0),(.085,.085,.125))); p.add(ball(.068,10,8),'#efc06a',M((0,.085,.17))); p.add(lathe([(.026,0),(0,.085)],6),'#d8503c',M((0,.08,.225),(HP,0,0)))
    for k in (1,-1): p.add(ball(.014,6,4),'#17121c',M((k*.042,.108,.215)),var=0); p.add(ball(1,7,5),'#c98a3a',M((k*.08,.01,.08),(0,0,0),(.025,.055,.10)))
    p.add(tube([(0,-.03,-.32),(0,-.03,.10)],.018,5),'#4a2c1c'); return p
def pendulum(): p=Piece(); p.add(tube([(0,0,0),(0,-.62,0)],.012,4),'#d9a441'); p.add(ball(1,14,6),'#e8c06a',M((0,-.70,0),(0,0,0),(.11,.11,.025))); return p
def hand(l,w): p=Piece(); p.add(slab([(-w,-.02),(w,-.02),(w*.6,l*.7),(0,l),(-w*.6,l*.7)],.012,.002),'#3a2114',var=0); return p
def skis():
    p=Piece()
    for k in (1,-1):
        p.add(tube([(-.95,.03,.13*k),(.7,.03,.13*k),(.95,.06,.13*k),(1.12,.17,.13*k)],.05,6),'#d8503c',M(scl=(1,.5,1))); p.add(tube([(.12,.42,.42*k),(-.42,.02,.52*k)],.014,5),'#3a3440'); p.add(ring(.05,.008,8,3),'#3a3440',M((-.38,.05,.515*k)))
    return p
def sledge():
    p=Piece(); [p.add(box(1.15,.045,.13,.015),['#b8483c','#c9584a'][i%2],M((0,.32,-.24+i*.16))) for i in range(4)]; [p.add(box(.06,.05,.62,.01),'#7b4c30',M((x,.28,0))) for x in (-.4,.35)]
    for k in (1,-1): p.add(tube([(-.62,.05,.24*k),(.42,.05,.24*k),(.66,.14,.24*k),(.72,.32,.24*k)],.028,6),'#7b4c30'); [p.add(tube([(x,.05,.24*k),(x,.29,.24*k)],.022,5),'#7b4c30') for x in (-.4,.35)]
    p.add(tube([(.70,.32,.2),(1.15,.42,0),(.70,.32,-.2)],.012,4),'#e8c06a'); return p
def lodge_():
    W=World(True); W['table'].put(top(['#b07c46','#a57140','#bb884f'],'#7b4c30',brass='#d9a441')).put(foot('turned','#7b4c30','#d9a441')); W['stool'].put(stool_('cushion','#7b4c30','#b8483c','#e8c06a')); W['wreath'].put(wreath()); W['biscuits'].put(biscuits())
    for n,c in (('mug0','#b8483c'),('mug1','#2f6472'),('mug2','#d9a441')): W[n].put(mug(c,'#6b3a22','#f3ead6',1.25,True))
    W['lantern'].put(wheel()); W['flame'].put(wheelflames()); W['kettle'].put(kettle()); W['rocker'].put(rocker()); W['cuckoo'].put(cuckoo()); W['pend'].put(pendulum()); W['hand0'].put(hand(.13,.022)); W['hand1'].put(hand(.20,.016)); W['skis'].put(skis()); W['sledge'].put(sledge()); return W
SETS['lodge']=lodge_

def teapot():
    p=Piece(); b,g='#2f5d8a','#d9a441'; p.add(lathe([(0,0),(.12,0),(.19,.05),(.225,.13),(.19,.22),(.10,.26),(0,.26)],20),b); p.add(ring(.205,.010,20,4),g,M((0,.17,0))); p.add(lathe([(.10,.258),(.09,.285),(.02,.30),(0,.30)],14),b); p.add(ball(.028,7,5),g,M((0,.32,0))); p.add(tube([(.18,.08,0),(.29,.11,0),(.33,.20,0),(.39,.24,0)],.036,7,.019),b); p.add(tube([(-.17,.21,0),(-.30,.22,0),(-.32,.12,0),(-.20,.07,0)],.019,6),g)
    for k in range(6): a=k/6*TAU+.3; p.add(ball(1,6,4),'#f3ead6',M((math.cos(a)*.222,.11,math.sin(a)*.222),(0,-a+HP,0),(.022,.022,.006)),var=0)
    return p
def cup():
    p=Piece(); w='#f6f0e2'; p.add(lathe([(0,.010),(.09,.010),(.15,.030),(.155,.026),(.10,0),(0,0)],20,(2,)),w); p.add(ring(.150,.006,20,3),'#2f5d8a',M((0,.030,0))); p.add(lathe([(.045,.012),(.060,.02),(.088,.07),(.094,.115),(.086,.115),(.078,.09)],16),w); p.add(lathe([(.082,.094),(0,.094)],14),'#a8642e',var=0); p.add(ring(.091,.005,16,3),'#d9a441',M((0,.115,0))); p.add(tube([(.085,.095,0),(.14,.095,0),(.13,.045,0),(.075,.045,0)],.010,5),w); return p
def strap(): p=Piece(); p.add(box(.055,.52,.025,.008),'#6b4030',M((0,-.26,0))); p.add(ring(.125,.024,16,6),'#d9a441',M((0,-.64,0),(HP,0,0))); return p
def trolley():
    p=Piece(); 
    for y,c in ((.34,'#8a5636'),(.86,'#8a5636')): p.add(box(1.15,.06,.60,.02),c,M((0,y,0))); [p.add(tube([(-.57,y+.13,k*.30),(.57,y+.13,k*.30)],.014,4),'#d9a441') for k in (1,-1)]
    for x in (.52,-.52):
        for z in (.26,-.26): p.add(tube([(x,.12,z),(x,1.16,z)],.022,6),'#d9a441'); p.add(ring(.065,.022,10,5),'#2a2030',M((x,.085,z),(HP,0,0)))
    p.add(tube([(-.55,1.14,-.26),(-.72,1.18,-.2),(-.72,1.18,.2),(-.55,1.14,.26)],.022,5),'#d9a441'); p.put(teapot(),M((-.26,.89,.02),(0,.4,0),.95)); [p.put(cup(),M((x,.89,z),(0,x*9,0),.95)) for x,z in ((.10,.14),(.12,-.16),(.36,.0))]; p.add(box(.40,.10,.30,.03),'#c98a44',M((-.25,.42,0))); [p.add(ball(1,7,5),['#d8503c','#e8b04a','#e8d0a0'][i%3],M((.08+.15*(i%3),.43,-.12+.22*(i//3)),(0,0,0),(.065,.055,.065))) for i in range(6)]; return p
def spoked(red='#b8323c'): # a wheel of radius 1, its axle along z
    p=Piece(); p.add(ring(.90,.10,20,5),'#4a4658',M((0,0,0),(HP,0,0),(1,1.4,1))); p.add(ring(.80,.045,18,4),red,M((0,0,0),(HP,0,0),(1,2.4,1))); [p.add(plain(.075,.66,.09),red,M((0,0,0),(0,0,k*TAU/8)) @ M((0,.46,0))) for k in range(8)]; p.add(cyl(.17,.17,.30,10),'#d9a441',M((0,0,-.15),(HP,0,0))); return p
def crank(): p=Piece(); p.add(box(8.3,.26,.16,.04),'#c9ced8'); [p.add(cyl(.26,.26,.24,12),'#d9a441',M((x,0,-.12),(HP,0,0))) for x in (-3.9,0,3.9)]; return p
def pendant(): # a wide glass shade in a brass crown
    p=Piece(); g='#d9a441'; p.add(lathe([(.78,-.02),(.80,.02),(.66,.16),(.40,.34),(.22,.44),(.20,.50),(0,.52)],28),'#2f6a5c'); p.add(lathe([(.765,.0),(.63,.14),(.38,.30),(0,.40)][::-1],26),'#f6ecd0'); p.add(ring(.79,.032,30,6),g); p.add(ring(.42,.022,24,5),g,M((0,.335,0)))
    for k in range(20): a=k/20*TAU; p.add(ball(1,5,4),['#ffe2a6','#d9a441'][k%2],M((math.cos(a)*.79,-.085,math.sin(a)*.79),(0,0,0),(.022,.060,.022)))
    for k in range(8): a=k/8*TAU; p.add(tube([(math.cos(a)*.795,.03,math.sin(a)*.795),(math.cos(a)*.63,.19,math.sin(a)*.63),(math.cos(a)*.21,.47,math.sin(a)*.21)],.012,4),g)
    p.add(lathe([(.21,.48),(.24,.54),(.10,.62),(.07,.74),(0,.75)],14),g); p.add(tube([(0,.7,0),(0,4.0,0)],.030,6),g); return p
def train_():
    from train import seat
    W=World(True); W['table'].put(top(['#8a4a2c','#7d4227','#96543a'],'#5f2f1b',brass='#d9a441')).put(foot('turned','#5f2f1b','#d9a441')); W['stool'].put(stool_('cushion','#5f2f1b','#8f2a38','#d9a441')); W['teapot'].put(teapot()); W['cup'].put(cup()); W['strap'].put(strap()); W['trolley'].put(trolley()); W['wheel'].put(spoked()); W['wheel1'].put(spoked('#46465c')); W['crank'].put(crank())
    W['lantern'].put(pendant()); W['flame'].add(ball(.15,14,10),'#fffbe6',M((0,.10,0)),var=0)
    for k in (0,1): W['train%d'%k].put(traincar(1-k)); W['trainwin%d'%k].put(trainwin(1-k))
    return W
SETS['train']=train_

# ---------------------------------------------------------------- the detective's room
def glassgreen(): # a wide green glass shade with a brass rim
    p=Piece(); g='#d9a441'; p.add(lathe([(.86,-.03),(.88,.0),(.72,.17),(.50,.29),(.30,.38),(.20,.50),(.18,.56),(0,.57)],30),'#2f7a5a'); p.add(lathe([(.84,-.01),(.70,.14),(.46,.26),(.24,.33),(0,.36)][::-1],28),'#fff3d0'); p.add(ring(.87,.032,36,6),g,M((0,-.015,0))); p.add(ring(.31,.02,20,5),g,M((0,.38,0)))
    for k in range(10): a=k/10*TAU; p.add(tube([(math.cos(a)*.88,.0,math.sin(a)*.88),(math.cos(a)*.725,.178,math.sin(a)*.725),(math.cos(a)*.505,.298,math.sin(a)*.505),(math.cos(a)*.305,.385,math.sin(a)*.305)],.010,4),'#256348')
    p.add(lathe([(.19,.50),(.21,.56),(.09,.64),(.07,.74),(0,.75)],14),g); p.add(tube([(0,.7,0),(0,4.0,0)],.030,6),g); return p
def disc(): p=Piece(); p.add(cyl(.42,.42,.026,30),'#17121c'); [p.add(ring(r,.004,28,3),'#3a3346',M((0,.026,0)),var=0) for r in (.22,.29,.36)]; p.add(cyl(.14,.14,.030,18),'#d83a3a'); p.add(box(.09,.004,.03,.001),'#fff3d0',M((.07,.031,0)),var=0); p.add(ball(.018,6,4),'#d9a441',M((0,.034,0))); return p
def umbrella(): # held over a small head; white cloth takes the second colour
    p=Piece(); n=8; R_=.62
    for k in range(n):
        a,b=k*TAU/n,(k+1)*TAU/n; f=lambda q,r,y:(math.cos(q)*r,y,math.sin(q)*r); m=(a+b)/2; V=[(0,.30,0),f(a,.34,.24),f(b,.34,.24),f(a,R_,.02),f(m,R_*.90,.055),f(b,R_,.02)]; F=[(0,2,1),(1,2,4),(1,4,3),(2,5,4)]; p.add((V,F),['#ffffff','#e6e6e6'][k%2],var=0,tint=1); p.add((np.array(V)-[0,.012,0],[g[::-1] for g in F]),'#b9b9b9',var=0,tint=1)
    p.add(tube([(0,.36,0),(0,-.85,0)],.016,6),'#5b3420'); p.add(tube([(0,-.85,0),(.02,-.93,0),(.07,-.93,0),(.08,-.88,0)],.022,5),'#d9a441'); return p
def moth(): p=Piece(); p.add(ball(1,7,5),'#8a7a5a',M((0,0,0),(0,0,0),(.030,.030,.070)),var=0); return p
def wing_(): p=Piece(); V=[(0,0,-.03),(.13,0,-.09),(.19,0,-.02),(.12,0,.03),(.14,0,.09),(.06,0,.10),(0,0,.04)]; F=[(0,i,i+1) for i in range(1,6)]; p.add((V,F),'#fff4d8',var=0); p.add((np.array(V)-[0,.004,0],[f[::-1] for f in F]),'#fff4d8',var=0); return p
def loupe(): p=Piece(); g='#d9a441'; p.add(ring(.17,.026,26,7),g,M((0,.03,0))); p.add(lathe([(.158,.026),(0,.040)],22),'#d9ecf4',var=0); p.add(tube([(.12,.03,.12),(.17,.032,.17)],.024,7),g); p.add(tube([(.17,.034,.17),(.36,.036,.36)],.036,8,.028),'#4a2a1a'); p.add(ball(.036,7,5),g,M((.365,.036,.365))); return p
def photos(): # three pictures of nobody in particular, and a pencil
    p=Piece()
    for i,(x,z,r) in enumerate(((0,0,.3),(.22,.10,-.25),(-.05,.26,.05))): T=M((x,.004+i*.004,z),(0,r,0)); p.add(plain(.26,.004,.32),'#fbf6e8',T,var=0); p.add(plain(.21,.002,.21),['#7f95a8','#a88f7a','#8fa58a'][i],T @ M((0,.003,-.02)),var=0); p.add(ball(1,9,5),['#33404e','#4a382c','#35452f'][i],T @ M((0,.004,-.05),(0,0,0),(.045,.002,.05)),var=0); p.add(ball(1,9,5),['#33404e','#4a382c','#35452f'][i],T @ M((0,.004,.05),(0,0,0),(.08,.002,.055)),var=0)
    p.add(tube([(-.30,.016,-.05),(-.12,.016,.22)],.014,6),'#e0a93a'); p.add(tube([(-.12,.016,.22),(-.10,.016,.25)],.014,5,.002),'#f0d8b0'); return p
def doorleaf(): # hinged at x=0, runs to x=2.2, looks towards +z
    p=Piece(); c,c2,g='#7a4a2e','#8f5a38','#d9a441'; p.add(box(2.18,2.32,.14,.03),c,M((1.10,1.18,0))); [p.add(box(1.7,1.6,.06,.03),c2,M((1.10,1.15,k*.075))) for k in (1,-1)]; [p.add(box(.32,2.30,.14,.03),c,M((1.10+k*.93,3.46,0))) for k in (1,-1)]; p.add(box(2.18,.30,.14,.03),c,M((1.10,4.70,0)))
    for k in (1,-1): p.add(ball(.095,9,6),g,M((2.02,2.0,k*.15))); p.add(box(.12,.34,.03,.01),g,M((2.02,2.0,k*.08)))
    return p
def study_():
    W=World(True); W['table'].put(top(['#7a4a2c','#6f4227','#84512f'],'#4f2d1a','#2f5a4a','#d9a441')).put(foot('turned','#5b3420','#d9a441')); W['stool'].put(stool_('cushion','#5b3420','#7d2230','#d9a441')); W['teapot'].put(teapot()); W['cup'].put(cup()); W['loupe'].put(loupe()); W['photos'].put(photos()); W['lantern'].put(glassgreen()); W['flame'].add(ball(.15,14,10),'#fffbe6',M((0,.10,0)),var=0)
    W['disc'].put(disc()); W['hand0'].put(hand(.30,.030)); W['hand1'].put(hand(.44,.020)); p=Piece(); p.add(tube([(0,0,0),(0,-1.55,0)],.014,4),'#d9a441'); p.add(ball(1,16,7),'#e8c06a',M((0,-1.62,0),(0,0,0),(.20,.20,.035))); W['pend'].put(p); W['moth'].put(moth()); W['wing'].put(wing_()); W['umbrella'].put(umbrella()); W['door'].put(doorleaf())
    a,b=car(); W['car'].put(a); W['cartrim'].put(b); return W
SETS['study']=study_
# ---------------------------------------------------------------- the library
def book_(w,h,d,c,p,T): p.add(box(w,h,d,.012),c,T); p.add(plain(w*.95,h*.70,d*.97),'#f3ead6',T @ M((w*.035,0,0)),var=.03); [p.add(plain(.012,h*1.02,.03),'#d9a441',T @ M((-w/2,0,k*d*.3)),var=0) for k in (1,-1)]
def books3(n=3,seed=0):
    p=Piece(); y=0
    for i in range(n): h=.062+.03*R(seed+i); w=.50-.04*i*R(seed+i+4); book_(w,h,.35,['#8f2a38','#2f5d6b','#c48a3a','#4d6e4b','#5a3d6b','#274060'][(seed+i)%6],p,M((0,y+h/2,0),(0,(R(seed+i*3)-.5)*.8,0))); y+=h
    return p
def ink(): p=Piece(); p.add(lathe([(0,0),(.075,0),(.085,.02),(.085,.06),(.045,.09),(.045,.105),(.03,.105),(.03,.08)],14),'#274060'); p.add(ring(.045,.008,12,4),'#d9a441',M((0,.105,0))); p.add(lathe([(.032,.092),(0,.092)],10),'#10142a',var=0); p.add(tube([(0,.08,0),(.07,.24,.03),(.18,.42,.08)],.007,4,.003),'#f6efe0'); V=[(.05,.20,.02),(.02,.33,.02),(.12,.47,.05),(.22,.52,.10),(.20,.40,.09),(.12,.26,.05)]; F=[(0,i,i+1) for i in range(1,5)]; p.add((V,F),'#fbf6e8',var=0); p.add((np.array(V)+[.003,0,-.006],[f[::-1] for f in F]),'#fbf6e8',var=0); return p
def candle_(): p=Piece(); g='#d9a441'; p.add(lathe([(0,0),(.15,0),(.17,.02),(.16,.03),(.05,.02),(.045,.06),(.06,.075),(0,.075)],18,(2,)),g); p.add(tube([(.15,.03,0),(.22,.06,0),(.20,.11,0),(.14,.05,0)],.011,5),g); p.add(cyl(.036,.038,.20,10),'#f6efdc',M((0,.075,0))); p.add(tube([(0,.275,0),(.003,.30,0)],.005,3),'#3a2a20'); return p
def brassring(): # a ring of six candles on chains
    p=Piece(); g='#c99a4a'; p.add(ring(.98,.045,40,7),g,M((0,.02,0),(0,0,0),(1,1.5,1))); p.add(ball(.15,12,8),g,M((0,.12,0)))
    for k in range(6):
        a=k/6*TAU+.26; C,S_=math.cos(a),math.sin(a); p.add(tube([(0,.12,0),(C*.45,.02,S_*.45),(C*.96,.02,S_*.96)],.026,6),g); T=M((C*.98,0,S_*.98)); p.add(lathe([(0,-.05),(.03,-.04),(.05,.03),(.10,.06),(.115,.09),(.09,.085),(0,.08)],12),'#d9a441',T); p.add(cyl(.040,.043,.19,10),'#f6efdc',T @ M((0,.08,0))); p.add(tube([(C*.98,.05,S_*.98),(C*.40,1.1,S_*.40),(0,1.6,0)],.011,4),g)
    p.add(tube([(0,.2,0),(0,5.6,0)],.026,6),g); p.add(ball(.07,8,6),'#d9a441',M((0,1.6,0))); p.add(lathe([(0,-.16),(.05,-.12),(.03,-.05),(.07,.0)],10),'#d9a441'); return p
def ringflames(): p=Piece(); [p.add(ball(1,9,7),'#fff0b0',M((math.cos(k/6*TAU+.26)*.98,.335,math.sin(k/6*TAU+.26)*.98),(0,0,0),(.040,.082,.040)),var=0) for k in range(6)]; return p
def planetarm(i):
    r,s,c=[(.85,.12,'#c9a48a'),(1.25,.17,'#e8b45a'),(1.70,.20,'#4f9ad0'),(2.15,.16,'#d0603a'),(2.75,.38,'#d8a878'),(3.40,.31,'#e6cf96')][i]; p=Piece(); g='#d9a441'; y=.5-i*.07; p.add(tube([(0,y,0),(r,y,0),(r,s*.8,0)],.020,5),g)
    f=(lambda V:np.where((np.sin(V[:,1]*22)>0)[:,None],hexc('#c98f5e'),hexc('#ead0a6'))) if i==4 else ((lambda V:np.where((noise(V[:,0]*7+3,V[:,2]*7+V[:,1]*9)>.12)[:,None],hexc('#7fb05a'),hexc('#3f8fd0'))) if i==2 else c); p.add(ball(s,20,14),f,M((r,0,0)),var=0)
    if i==2: p.add(tube([(r,.0,0),(r+.36,.10,0)],.007,3),g); p.add(ball(.055,8,6),'#efeae0',M((r+.36,.10,0)))
    if i==5: V,F=grid(28,1,lambda u,v:(math.cos(u*TAU)*(.42+.20*v),0,math.sin(u*TAU)*(.42+.20*v))); T=M((r,0,0),(.35,0,.12)); p.add((V,F),'#c9a45c',T,var=0); p.add((V,F[:,::-1]),'#a8844a',T,var=0)
    return p
def sun_(): p=Piece(); p.add(ball(.46,22,14),'#ffd76a',var=0); return p
def ladder(): # leans back against its rail: foot at z .0, top at z -1.05, y 5.0
    p=Piece(); c='#a5743c'; f=lambda y:(-1.05*y/5.0)
    for k in (1,-1): p.add(tube([(k*.34,.10,f(.1)),(k*.30,5.05,f(5.05))],.050,6),c); p.add(cyl(.10,.10,.07,12),'#d9a441',M((k*.34-.035,.10,0),(0,0,-HP))); p.add(tube([(k*.30,5.0,f(5.0)),(k*.30,5.12,f(5.0)-.14)],.028,5),'#d9a441')
    [p.add(box(.66,.05,.16,.02),'#c98f52',M((0,.45+i*.44,f(.45+i*.44)))) for i in range(11)]; return p
def bookcart():
    from lodge import books
    p=Piece(); c='#8a5636'
    for y in (.30,.82): p.add(box(1.20,.06,.56,.02),c,M((0,y,0))); books(p,-.54,.54,y+.03,0,.36,int(y*50),M((0,0,-.02)),0)
    for x in (.58,-.58): p.add(box(.05,.75,.56,.02),c,M((x,.68,0))); [(p.add(tube([(x,.10,z),(x,1.14,z)],.024,5),'#d9a441'),p.add(ring(.065,.022,10,5),'#2a2030',M((x,.085,z),(HP,0,0)))) for z in (.25,-.25)]
    p.add(tube([(-.58,1.12,-.25),(-.74,1.16,-.2),(-.74,1.16,.2),(-.58,1.12,.25)],.022,5),'#d9a441'); return p
def globe_(): p=Piece(); p.add(ball(.78,26,17),lambda V:(lambda k:np.where((k>.22)[:,None],hexc('#7fa65a'),np.where((k>.12)[:,None],hexc('#d9c08a'),hexc('#3f86b0'))))(noise((V[:,0]+3)*1.9+V[:,1],(V[:,2]+V[:,1]*1.3)*1.9)),var=0); p.add(tube([(0,.86,0),(0,-.86,0)],.03,6),'#d9a441'); return p
def secretcase(): # the case that is a door: hinged at x=0, z=.62
    from library import case,BW
    p=Piece(); case(p,BW/2,BW-.03,0,5,.94,4242); p.add(plain(BW-.06,5.1,.04),'#4d2c1b',M((BW/2,2.55,.03))); return Piece([(V-[0,0,.62],F,c,o) for V,F,c,o in p])
def frontleaf(k): # one wing of the front door, hinged at x=0, runs to x=1.34, looks towards +z
    p=Piece(); c,c2,g='#5b3420','#6d4229','#d9a441'; p.add(box(1.34,4.75,.16,.04),c,M((.67,2.39,0)))
    for y,h in ((1.05,1.5),(2.95,1.5),(4.25,.6)): [p.add(box(1.02,h,.07,.04),c2,M((.67,y,q*.085))) for q in (1,-1)]
    for q in (1,-1): p.add(ball(.10,9,6),g,M((1.20,2.02,q*.17))); p.add(box(.12,.40,.03,.01),g,M((1.20,2.02,q*.09)))
    return p
def rail_(): p=Piece(); p.add(tube([(-8.0,4.80,-7.74),(-2.0,4.80,-7.74)],.040,6),'#d9a441'); [p.add(tube([(x,4.80,-7.74),(x,4.80,-7.95)],.028,5),'#d9a441') for x in (-7.9,-5.1,-2.1)]; return p
def leaf_(): p=Piece(); p.add(([(-.10,0,0),(0,.02,.05),(.12,0,0),(0,.02,-.05)],[(0,2,1),(0,3,2)]),'#ffffff',var=0); return p
def library_():
    W=World(True); W['table'].put(top(['#6d4229','#613a24','#784a2e'],'#472818','#2f6660','#d9a441')).put(foot('turned','#4d2c1b','#d9a441')); W['stool'].put(stool_('cushion','#4d2c1b','#2f6660','#d9a441')); W['books'].put(books3(3,0)); W['books1'].put(books3(2,7)); W['ink'].put(ink()); W['candle'].put(candle_()); W['wick'].add(ball(1,8,6),'#fff0b0',M((0,.335,0),(0,0,0),(.026,.052,.026)),var=0); W['lantern'].put(brassring()); W['flame'].put(ringflames())
    [W['arm%d'%i].put(planetarm(i)) for i in range(6)]; W['sun'].put(sun_()); W['ladder'].put(ladder()); W['cart'].put(bookcart()); W['globe'].put(globe_()); W['leaf'].put(leaf_()); W['secret'].put(secretcase()); W['frontleaf'].put(frontleaf(0)); W['rail'].put(rail_()); return W
SETS['library']=library_
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 48
    for n in sys.argv[3:] or list(SETS): save(out,SETS[n](),n+'-props',smp)
