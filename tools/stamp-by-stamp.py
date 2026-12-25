# "Stamp by Stamp", second version: Stamp the Word's own music. The owner, 25 Dec
# 2026: "more upbeat", "Heavenly and sports theme", and trumpets. F major. The
# trumpets have the hook: low and soft while people read and stamp, an octave up
# when the crowd has clapped them in. Played by tools/band.py.
#   st2-calm  first page, lobby, results   108, 24 bars
#   st2-play  the round: gates, hook, strings, hook on bells, crowd, hook at full height   116, 40 bars
from band import *
from band import _I
# the hook: written an octave under where the lift plays it
HOOK=[('C4',1),('F4',1.5),('G4',.5),('A4',1), ('G4',1.5),('E4',.5),('C4',2), ('D4',1),('F4',1.5),('G4',.5),('A4',1), ('Bb4',1.5),('A4',.5),('F4',2),
      ('C4',1),('F4',1.5),('G4',.5),('A4',1), ('C5',1.5),('Bb4',.5),('G4',2), ('A4',1),('Bb4',1),('D5',1),('C5',1), ('C5',3),(None,1)]
SEC =[('A3',1),('C4',1.5),('E4',.5),('F4',1), ('E4',1.5),('C4',.5),('G3',2), ('A3',1),('D4',1.5),('E4',.5),('F4',1), ('F4',1.5),('F4',.5),('D4',2),
      ('A3',1),('C4',1.5),('E4',.5),('F4',1), ('E4',1.5),('G4',.5),('E4',2), ('F4',1),('F4',1),('Bb4',1),('A4',1), ('G4',3),(None,1)]
SONG=[('D5',2),('F5',2), ('E5',2),('G5',2), ('A5',3),('G5',1), ('F5',2),('A5',2), ('Bb5',2),('A5',1),('G5',1), ('C6',2),('Bb5',1),('G5',1), ('A5',4), ('G5',2),('E5',2)]
LOW =[('Bb4',2),('D5',2), ('C5',2),('E5',2), ('E5',3),('E5',1), ('D5',2),('F5',2), ('G5',2),('F5',1),('D5',1), ('E5',2),('G5',1),('E5',1), ('F5',4), ('E5',2),('C5',2)]
CA=['F','C','Dm','Bb','F','C','Bb','C']; CB=['Bb','C','Am','Dm','Gm','C','F','C']
R={'F':41,'C':36,'D':38,'B':46,'A':45,'G':43}
def root(c): return 46 if c=='Bb' else R[c[0]]
def tri(c,base): r=root(c); t=[r,r+(3 if c.endswith('m') else 4),r+7]; return sorted(((x-base)%12)+base for x in t)
def dr(): return dict(k=KICK(),bd=BD(),s=SNARE(),sn=SN2(),h=HH(),c=CR(),t1=T1(),t2=T2(),t3=T3(),cl=CLAP(),sc=SOLOCLAP(),ta=TAMB(),sh=TSH(),cs=CRESC(),cy=CLASH(),tr=TRI())
def pads(s,ch,st,v=.6,g=1,hi=True):
    for i,c in enumerate(ch):
        b=(st+i)*4; t=tri(c,60); r=root(c)
        s.play('str','vla',[(t[:2],4)],start=b,v=v,leg=1.02,rel=.35,early=.06,pan=.2,att=.05,g=g); s.play('str','vc',[([r,t[0]-12 if t[0]-12>r else r+7],4)],start=b,v=v,leg=1.02,rel=.3,early=.06,pan=.35,att=.05,g=g)
        if hi: s.play('str','vln',[([t[1]+12,t[2]+12] if hi==1 else [t[2]+12],4)],start=b,v=v,leg=1.02,rel=.35,early=.06,pan=-.3,att=.05,g=g*.8)
def organ(s,ch,st,g=1):
    for i,c in enumerate(ch): 
        for m in tri(c,60)+[root(c)]: s.play('organ','org',[(m,4)],start=(st+i)*4,v=.8,leg=1.0,rel=.18,g=g,early=.02)
def choir(s,ch,st,g=1,up=0):
    """voices move as little as they can from chord to chord"""
    last=None
    for i,c in enumerate(ch):
        cls=[(root(c)+k)%12 for k in(0,3 if c.endswith('m') else 4,7)]; best=None
        for inv in range(3):
            v=[]; f=58+up
            for k in range(3):
                q=cls[(inv+k)%3]; m=f+((q-f)%12); v.append(m); f=m+1
            cost=sum(abs(x-y) for x,y in zip(v,last)) if last else abs(v[0]-60-up); 
            if v[-1]>76+up: cost+=20
            if best is None or cost<best[0]: best=(cost,v)
        last=best[1]; sec=4*s.beat+.5
        for j,m in enumerate(last+[last[0]-12]):
            x=aah(m,sec).copy(); k=int(.5*SR); x[-k:]*=(np.cos(np.linspace(0,np.pi,k))*.5+.5)[:,None]; s.put('choir',x,(st+i)*4,g*(1 if j<3 else .8),(-.3,.0,.3,.1)[j],.09,.01)
def harp(s,ch,st,pat='up',v=.7,g=1):
    for i,c in enumerate(ch):
        t=tri(c,60); L=[t[0],t[1],t[2],t[0]+12,t[1]+12,t[0]+12,t[2],t[1]] if pat=='up' else [t[0]+12,t[2],t[1]+12,t[0]+12,t[2]+12,t[1]+12,t[0]+12,t[2]]
        for e,m in enumerate(L): s.play('harp','harp',[(m,.5)],start=(st+i)*4+e*.5,v=v,leg=2.6,rel=.3,pan=-.25,g=g*(1 if e%4==0 else .8))
        s.play('harp','harp',[(root(c),2)],start=(st+i)*4,v=v,leg=1.5,rel=.3,pan=-.25,g=g)
def gliss(s,beat,lo=53,n=16,step=.125):
    sc=[0,2,4,5,7,9,10]; L=[k for k in range(lo,lo+40) if (k-5)%12 in(0,2,4,7,9)][:n]
    for i,m in enumerate(L): s.play('harp','harp',[(m,.5)],start=beat+i*step,v=.5+.4*i/n,leg=3,rel=.4,pan=-.25,g=.8)
def bass(s,ch,st,mode='pop',v=.75):
    for i,c in enumerate(ch):
        r=root(c); r=r-12 if r-12>=29 else r; b=(st+i)*4; n=ch[(i+1)%len(ch)]; q=root(n); q=q-12 if q-12>=29 else q
        P={'pop':[(0,0,1.5),(1.5,0,.5),(2,7,1),(3,12,.5),(3.5,q-r+(2 if q<r else -1 if q>r else 7),.5)],'hold':[(0,0,3),(3,0,1)],'eights':[(k/2,(0,0,12,0,7,0,12,0)[k],.5) for k in range(8)]}[mode]
        for t,m,l in P: s.play('bass','bass',[(r+m,l)],start=b+t,v=v,leg=.9,rel=.05)
def kit(s,d,bars,feel):
    bars=list(bars)
    if feel=='read':     # under reading: a soft walk, claps far back
        s.pat('kick',d['k'],'X.....x.X.x.....',bars,.8); s.pat('claps',d['cl'],'....x.......x...',bars,.8); s.pat('shk',d['sh'],'x.o.x.o.x.o.x.o.',bars,.5,pan=.35)
        s.pat('toms',d['t3'],'..........x...x. ................',bars,.4,pan=.25)
    if feel=='walk':
        s.pat('kick',d['k'],'X.....x.X.x.....',bars,.8); s.pat('claps',d['cl'],'....X.......X... ....X.......X.x.',bars,.8); s.pat('shk',d['sh'],'X.o.x.o.X.o.x.o.',bars,.6,pan=.35); s.pat('big',d['bd'],'X...............',bars,.6); s.pat('toms',d['t2'],'..........x...xx ................',bars,.5,pan=-.2); s.pat('snare',d['s'],'....x.......x...',bars,.4)
    if feel=='stadium':
        s.pat('kick',d['k'],'X..x..x.X..x....',bars,.88); s.pat('claps',d['cl'],'....X.......X... ....X..x....X.xX',bars,.9); s.pat('snare',d['s'],'....X.......X..o',bars,.75); s.pat('shk',d['ta'],'x.X.x.X.x.X.x.X.',bars,.55,pan=.35); s.pat('big',d['bd'],'X.......X.x.....',bars,.8); s.pat('toms',d['t3'],'......x...x...x.',bars,.55,pan=.25); s.hit('crash',d['c'],bars[0]*4,.85,pan=-.3)
    if feel=='crowd':    # boom boom, and the whole stand clapping
        s.pat('big',d['bd'],'X...X...X.X.X...',bars,.85); s.pat('kick',d['k'],'X...X...X.X.X...',bars,.8); s.pat('claps',d['cl'],'..X...X...X...XX ..X...X.X.X.X.X.',bars,.95); s.pat('toms',d['t2'],'......x.......xx',bars,.6,pan=-.2)
def roll(s,d,bar,big=1):
    b=bar*4
    for i,(k,t) in enumerate([('t1',2),('t1',2.5),('t2',2.75),('t2',3),('t3',3.25),('t3',3.5),('t3',3.75)]): s.hit('toms',d[k],b+t,.45+.4*i/7*big,pan={'t1':-.35,'t2':0,'t3':.3}[k])
def trumpets(s,st,tr=0,v=.8,g=1,two=True,k='tpt'):
    s.play('tpt',k,HOOK,start=st*4,tr=tr,v=v,leg=.98,rel=.09,early=.012,pan=-.18,g=g)
    if two: s.play('tpt',k,SEC,start=st*4,tr=tr,v=v*.9,leg=.98,rel=.09,early=.012,pan=.22,g=g*.8)
def bells(s,seq,st,tr=0,k='glock',v=.6,g=1): s.play('bell',k,[(p,d) for p,d,*_ in seq],start=st*4,tr=tr,v=v,leg=3,rel=.5,pan=.3,g=g)
def toll(s,ch,st,every=2,g=1):
    for i in range(0,len(ch),every): s.play('tub','tub',[(tri(ch[i],60)[0],4)],start=(st+i)*4,v=.6,leg=1.5,rel=.6,pan=-.1,g=g)
def horns(s,ch,st,v=.6,g=1):
    for i,c in enumerate(ch): t=tri(c,53); s.play('horn','hn',[(t,4)],start=(st+i)*4,v=v,leg=.98,rel=.2,early=.03,pan=.3,g=g)
def stabs(s,ch,st,hits,v=.9,g=1):
    for i,c in enumerate(ch):
        for t in hits[i%len(hits)]: x=tri(c,65); s.play('tpts','tpts',[(x[1:],.45)],start=(st+i)*4+t,v=v,pan=.1,g=g); s.play('tpts','tbs',[([x[0]-12,x[2]-12],.45)],start=(st+i)*4+t,v=v,pan=-.25,g=g)
MIXS=dict(kick=(-.5,-28,[(40,0),(70,2),(250,-3),(400,-3),(1800,2),(3500,9),(7000,3)]),big=(-2,-10,[(30,-6),(60,0),(300,0),(1500,5),(5000,3)]),snare=(-4,-12,[(150,-6),(4000,1)]),claps=(-3,-10,[(300,-20),(1000,0),(9000,-2)]),shk=(-11,-18,[(500,-30),(2000,0),(14000,-3)]),toms=(0,-10,[(60,0),(110,2),(400,-1),(3000,8)]),crash=(-9,-12,[(200,-30),(600,-6),(5000,-2),(16000,-5)]),
  bass=(0,-40,[(35,-6),(60,1),(120,2),(300,-2),(900,2),(2200,2),(6000,-10)]),str=(-4,-9,[(80,-10),(200,-2),(2500,1),(9000,0)]),song=(-1,-8,[(200,-14),(500,0),(3000,1),(10000,-2)]),harp=(-3,-10,[(80,-6),(250,-2),(2500,3),(9000,0)]),tpt=(1,-8,[(200,-10),(500,0),(1800,1),(5000,0),(9000,-3)]),tpts=(-5,-8,[(120,-12),(300,-1),(2500,1),(9000,-1)]),horn=(-6,-8,[(120,-10),(600,0)]),
  bell=(-9,-7,[(500,-20),(1500,0),(6000,-3)]),tub=(-10,-6,[(200,-10),(800,0),(6000,-4)]),organ=(-6,-8,[(100,-8),(250,-3),(2000,0),(6000,-6)]),choir=(-5,-6,[(120,-14),(300,-2),(1000,1),(4000,0)]),timp=(-1,-9,[(40,0),(150,3),(400,4),(2000,4)]),fx=(-10,-10,None))
def prep():
    """organ and choir are laid out unlike the rest: teach the sampler where their notes are"""
    if 'org' in _I: return
    i=Inst.__new__(Inst); i.sec=6; i.rr=0; i.c={}; i.z={}
    for f in G(V+'Keys/Organ/Quiet/NT5_Man3Quiet_*.wav'): 
        n=int(re.search(r'Quiet_(\d+)_',f).group(1)); i.z[n-86]={'1':[f]}
    _I['org']=i
def play():
    prep(); s=Song(116,40,8); d=dr()
    # 0-3 the gates open
    pads(s,['F','Bb','F','C'],0,.5); choir(s,['F','Bb','F','C'],0,.9); gliss(s,0); harp(s,['F','Bb','F','C'],0,'up'); toll(s,['F','Bb','F','C'],0); s.pat('claps',d['cl'],'....x.......x...',[1,2,3],.7); s.pat('kick',d['k'],'X.......X.......',[0,1,2,3],.6); s.pat('shk',d['sh'],'x.o.x.o.x.o.x.o.',[2,3],.5,pan=.35); bass(s,['F','Bb','F','C'],0,'hold'); s.play('tpt','tpt',[('C5',1.5),('A4',.5),('C5',2),('D5',1.5),('Bb4',.5),('D5',2)],start=0,tr=0,v=.4,leg=.98,rel=.1,g=.7); roll(s,d,3,.6)
    # A 4-11 trumpets, soft and low, while people read
    kit(s,d,range(4,12),'read'); harp(s,CA,4); bass(s,CA,4); pads(s,CA,4,.4,.8,hi=2); trumpets(s,4,0,.42,.75); bells(s,HOOK,8,24,g=.8) if 0 else None; toll(s,CA,4,4); roll(s,d,11,.5)
    # B 12-19 strings sing, choir behind them
    kit(s,d,range(12,20),'walk'); harp(s,CB,12,'down'); bass(s,CB,12); choir(s,CB,12,1); s.play('song','vln',SONG,start=48,v=.7,leg=1.04,rel=.2,early=.06,pan=-.2,att=.03); s.play('song','vla',LOW,start=48,v=.7,leg=1.04,rel=.2,early=.06,pan=.25,att=.03,g=.8); pads(s,CB,12,.4,.7,hi=False); horns(s,CB[4:],16,.4); bells(s,SONG,12,12,g=.8); roll(s,d,19)
    # A2 20-27 hook handed to bells and harp, horns under, trumpets answer
    kit(s,d,range(20,28),'walk'); harp(s,CA,20,'down'); bass(s,CA,20); horns(s,CA,20,.5); bells(s,HOOK,20,24,g=1.1); s.play('song','vln',HOOK,start=80,tr=12,v=.6,leg=1.03,rel=.15,early=.06,pan=-.2,att=.03,g=.9); organ(s,CA,20,.8); trumpets(s,20,0,.5,.6); s.play('tpts','tpts',[(None,2),(['A4','C5'],.5),(['C5','F5'],1.5)],start=23*4,v=.6); roll(s,d,27)
    # crowd 28-31
    kit(s,d,range(28,32),'crowd'); X=['Dm','Bb','F','C']; organ(s,X,28,1); choir(s,X,28,1); bass(s,X,28,'hold'); stabs(s,X,28,[(0,),(0,),(0,),(0,2,3)],.7); toll(s,X,28,1); s.hit('crash',d['c'],112,.7); timp(s,'timp',48,31*4+2,.7); timp(s,'timp',48,31*4+3,.8); timp(s,'timp',48,31*4+3.5,.9); s.hit('fx',d['cs'],31*4-.2,.8); gliss(s,31*4+2)
    # lift 32-39 the hook at full height
    kit(s,d,range(32,40),'stadium'); harp(s,CA,32,'down'); bass(s,CA,32,'eights'); choir(s,CA,32,1.1); pads(s,CA,32,.7,.9); trumpets(s,32,12,.72,1.1); trumpets(s,32,0,.6,.6,two=False); horns(s,CA,32,.7); bells(s,HOOK,32,24,g=1); toll(s,CA,32,2); timp(s,'timp',41,128,.9); timp(s,'timp',48,39*4+3,.7); roll(s,d,39)
    return s,level(s,MIXS,room(s.n,2.1,5000,pre=.02),-18.5,[(0,-.2),(4,.5),(12,-.4),(20,-.2),(28,0),(32,-1.6)])
def calm():
    prep(); s=Song(108,24,9); d=dr()
    kit(s,d,range(0,8),'walk'); s.hit('crash',d['c'],0,.7); gliss(s,0); harp(s,CA,0); bass(s,CA,0); pads(s,CA,0,.5,.8); choir(s,CA,0,.8); trumpets(s,0,12,.45,1); toll(s,CA,0,4); roll(s,d,7)
    kit(s,d,range(8,16),'walk'); harp(s,CB,8,'down'); bass(s,CB,8); choir(s,CB,8,1.1); s.play('song','vln',SONG,start=32,v=.7,leg=1.04,rel=.2,early=.06,pan=-.2,att=.03); s.play('song','vla',LOW,start=32,v=.7,leg=1.04,rel=.2,early=.06,pan=.25,att=.03,g=.8); bells(s,SONG,8,12); horns(s,CB,8,.4); organ(s,CB,8,.7); roll(s,d,15); s.hit('fx',d['cs'],15*4-.2,.7); timp(s,'timp',48,15*4+3,.7)
    kit(s,d,range(16,24),'stadium'); harp(s,CA,16,'down'); bass(s,CA,16); choir(s,CA,16,1); pads(s,CA,16,.6); trumpets(s,16,12,.65,1.05); horns(s,CA,16,.6); bells(s,HOOK,16,24); toll(s,CA,16,2); stabs(s,CA[6:],22,[(3,),(3,3.5)],.6); roll(s,d,23,.7)
    return s,level(s,MIXS,room(s.n,2.3,5000,pre=.02),-18.5,[(0,0),(8,0),(16,-.4)])
make({'st2-play':play,'st2-calm':calm})
