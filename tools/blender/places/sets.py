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
    if inlay: V,F=lathe([(R0*.80,.2025),(0,.2025)],56); pc.add((V,F),inlay,var=0); pc.add(ring(R0*.80,.012,56,4),brass or '#d9a441',M((0,.203,0))); pc.add(ring(R0*.745,.005,56,3),brass or '#d9a441',M((0,.204,0)))
    if brass: 
        for k in range(24): a=k*TAU/24; pc.add(ball(.022,6,4),brass,M((math.cos(a)*(R0+lip-.004),.13,math.sin(a)*(R0+lip-.004))))
    return pc
def foot(kind,c,c2=None):
    pc=Piece()
    if kind=='stump': pc.add(lathe([(.62,.07),(.55,-.4),(.60,-1.0),(.78,-1.6),(1.05,-1.93)],14),lambda V:hexc(c)*(1+.22*np.sin(np.arctan2(V[:,2],V[:,0])*11))[:,None],var=0); [pc.add(tube([(math.cos(a)*.6,-1.35,math.sin(a)*.6),(math.cos(a)*1.05,-1.75,math.sin(a)*1.05),(math.cos(a+.1)*1.45,-1.93,math.sin(a+.1)*1.45)],.20,7,.07),c) for a in np.arange(5)*TAU/5+.3]
    if kind=='turned':
        pc.add(lathe([(.66,.06),(.40,-.06),(.24,-.28),(.33,-.52),(.36,-.72),(.20,-.98),(.24,-1.10),(.34,-1.22),(.34,-1.42),(0,-1.42)],18),c)
        for k in range(4): a=k*HP+PI/4; f=lambda r,y:(math.cos(a)*r,y,math.sin(a)*r); pc.add(tube([f(.18,-1.22),f(.52,-1.34),f(.82,-1.62),f(1.06,-1.80)],.15,8,.085),c); pc.add(ball(.13,9,6),c2 or c,M(f(1.10,-1.79)))
        for y,r in ((-.52,.335),(-1.12,.27)): pc.add(ring(r,.028,18,5),c2 or c,M((0,y,0)))
    if kind=='steel':
        pc.add(lathe([(.50,.07),(.16,-.10),(.13,-.4),(.13,-1.5),(.22,-1.72),(.80,-1.84),(.84,-1.90),(0,-1.90)],18,(5,)),c)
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
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 48
    for n in sys.argv[3:] or list(SETS): save(out,SETS[n](),n+'-props',smp)
