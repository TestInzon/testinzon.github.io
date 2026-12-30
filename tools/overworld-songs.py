# The songs of 13 Overworld: one for each of its places, by day and by night (the owner, 30 Dec 2026: "Biome theme songs").
# Every place has a tune, a tempo and a band of its own. What makes them one world is four bars that all of them share,
# MO, the road's call: each song opens with it, on the instrument of that place, and comes home on it at the end.
# By night the same song, bar for bar and at the same speed, is played by a few quiet players, so that day can turn
# into night in the middle of a bar (sfx.js, `along`).
#   ow-<place>       by day           ow-<place>-n     by night
# All major, no singing, no credit needed: the recordings are the ones band.py names, all CC0; what no free recording
# gives (a banjo, reeds, a steel pan, the waves, the crickets) is drawn from numbers here or in race-day-maps.py.
#   BAND_SAMPLES=/a/folder python3 tools/overworld-songs.py [ow-lake ow-lake-n ...]          STEMS=/a/folder/ keeps the parts for measuring
import os, sys
_t=os.path.dirname(os.path.abspath(__file__)); src=open(os.path.join(_t,'house-tune.py')).read().replace('%24','%len(CH)')
exec(src[:src.index("exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'house-bands.py'))")])
R8=lambda a,b: list(range(a,b))
MO=[('E4',1),('F4',.5),('G4',1.5),('C5',1), ('B4',1.5),('G4',.5),('D4',2), ('A4',1),('G4',.5),('F4',1.5),('D5',1), ('C5',3),(None,1)]
MOC=['C','G','F/G','C']
def ch(s): return [tuple(c.split('/')) if '/' in c else (c,c) for c in s.split()]
def tune(s):
    """'G4 .5 A4 .5 | - 1': bars of four beats, counted"""
    o=[]
    for i,b in enumerate(s.split('|')):
        w=b.split(); e=[(None if w[j]=='-' else w[j],float(w[j+1])) for j in range(0,len(w),2)]; assert sum(x[1] for x in e)==4,(i,b); o+=e
    return o
SONG=dict(
 village=dict(bpm=116,key=0,swing=.05,a='C Am F G C Am Dm/G C',b='F G Em Am Dm G C G',form='MAAB',
  A='G4 .5 A4 .5 G4 .5 E4 .5 C5 1 G4 1 | A4 .5 B4 .5 C5 1 A4 1 E4 1 | F4 .5 G4 .5 A4 .5 C5 .5 A4 1 F4 1 | G4 1.5 D5 .5 B4 1 - 1 | G4 .5 A4 .5 G4 .5 E4 .5 C5 1 E5 1 | D5 .5 C5 .5 A4 1 C5 1 E5 1 | F5 1 D5 .5 A4 .5 B4 1 D5 1 | C5 3 - 1',
  B='A4 1.5 C5 .5 F5 2 | D5 1.5 E5 .5 D5 1 B4 1 | G4 1 B4 1 E5 2 | C5 1.5 B4 .5 A4 2 | F4 1 A4 1 D5 1 F5 1 | E5 .5 D5 .5 B4 1 G4 1 D5 1 | E5 1.5 D5 .5 C5 1 G4 1 | B4 1 D5 1 G4 2'),
 lake=dict(bpm=80,key=5,swing=0,a='C Em F C Am F Dm G',b='F C Dm Am F G C C',form='MAB',
  A='G4 1 E5 2 D5 1 | B4 3 G4 1 | A4 1 C5 2 A4 1 | G4 3 - 1 | A4 1 E5 2 C5 1 | F5 1.5 E5 .5 C5 2 | D5 1.5 E5 .5 F5 1 A4 1 | B4 1 D5 3',
  B='C5 1 A4 1 C5 1 F5 1 | E5 3 G4 1 | A4 1 D5 1.5 E5 .5 F5 1 | E5 2 C5 2 | A5 1.5 G5 .5 F5 1 C5 1 | D5 1 G5 2 F5 1 | E5 4 | - 4'),
 mountain=dict(bpm=92,key=2,swing=0,a='C F C G Am F C/G C',b='Am Em F C Dm Am F G',form='MAB',
  A='E4 1.5 D4 .5 E4 1 G4 1 | A4 3 G4 1 | G4 1.5 E4 .5 G4 1 C5 1 | D5 3 B4 1 | C5 1.5 B4 .5 C5 1 E5 1 | F5 2 C5 2 | E5 1 C5 1 D5 1 B4 1 | C5 4',
  B='A4 1 C5 1 E5 2 | D5 1 B4 1 G4 2 | A4 1 C5 1 F5 1.5 E5 .5 | E5 2 C5 2 | D5 1 F5 1 A5 2 | G5 1 E5 1 C5 2 | A4 1 C5 1 F5 2 | G5 2 B4 1 D5 1'),
 harvest=dict(bpm=126,key=-5,swing=.02,a='C F C G C F G C',b='Am F C G Am F G C',form='MAAB',
  A='E5 .5 C5 .5 E5 .5 G5 .5 E5 1 C5 1 | A5 .5 F5 .5 C5 .5 F5 .5 A5 1 F5 1 | G5 .5 E5 .5 C5 .5 E5 .5 G5 1 E5 1 | D5 .5 E5 .5 D5 .5 B4 .5 G4 1 - 1 | E5 .5 C5 .5 E5 .5 G5 .5 E5 1 C5 1 | A5 1 G5 .5 F5 .5 E5 .5 F5 .5 A5 1 | G5 .5 F5 .5 D5 .5 B4 .5 D5 1 G4 1 | C5 1 E5 .5 G4 .5 C5 2',
  B='E5 1.5 D5 .5 C5 1 A4 1 | C5 1.5 A4 .5 F5 2 | E5 1.5 D5 .5 C5 1 G4 1 | B4 1 D5 1 G5 2 | E5 1.5 G5 .5 A5 1 E5 1 | F5 1 E5 .5 D5 .5 C5 2 | D5 1 E5 .5 D5 .5 B4 1 G4 1 | C5 4'),
 circuit=dict(bpm=140,key=-3,swing=0,a='C G Am F C G F G',b='F G Em Am F G C G',form='MAAB',
  A='E5 .5 E5 .5 - .5 D5 .5 C5 .5 D5 .5 E5 1 | D5 1.5 B4 .5 G4 2 | C5 .5 C5 .5 - .5 B4 .5 A4 .5 B4 .5 C5 1 | A4 1.5 C5 .5 F5 2 | E5 .5 E5 .5 - .5 F5 .5 G5 .5 E5 .5 C5 1 | D5 1 B4 .5 D5 1.5 G5 1 | A5 .5 G5 .5 F5 .5 E5 .5 F5 1 C5 1 | D5 3 - 1',
  B='A4 1 C5 1 F5 2 | D5 1 E5 .5 D5 .5 B4 2 | B4 1 E5 1 G5 2 | E5 1 C5 .5 B4 .5 A4 2 | F5 1.5 E5 .5 C5 1 A4 1 | B4 1 D5 1 G5 1 F5 1 | E5 1.5 D5 .5 C5 2 | G4 .5 B4 .5 D5 .5 B4 .5 D5 1 G5 1'),
 beach=dict(bpm=104,key=4,swing=.06,a='C F C G C F Dm/G C',b='Am F C G Am F G G',form='MAB',
  A='E5 .5 G5 1 E5 .5 C5 2 | F5 .5 A5 1 F5 .5 C5 2 | E5 .5 G5 1 C6 .5 G5 1 E5 1 | D5 1.5 B4 .5 D5 2 | E5 .5 G5 1 E5 .5 C5 2 | F5 .5 A5 1 G5 .5 F5 1 A5 1 | F5 1 D5 .5 F5 .5 D5 1 B4 1 | C5 3 - 1',
  B='C5 1 E5 1 A5 2 | G5 .5 F5 .5 C5 1 A4 2 | G4 1 C5 1 E5 2 | D5 1.5 E5 .5 D5 1 B4 1 | C5 1 E5 1 A5 1.5 G5 .5 | F5 2 C5 1 F5 1 | G5 1 D5 1 B4 2 | D5 1 E5 .5 F5 .5 G5 2'))
CH=[]
class Place(Home):
    """a song: MO, its tune once or twice, its middle, MO again. s.at: where each part begins"""
    def __init__(h,name,seed):
        global CH
        q=h.q=SONG[name]; h.key=q['key']; h.A=tune(q['A']); h.B=tune(q['B']); parts=[]; b=0; L=[]
        for c in q['form']+'M': k={'M':MOC and ch(' '.join(MOC)),'A':ch(q['a']),'B':ch(q['b'])}[c]; parts.append((c,b)); b+=len(k); L+=k
        CH=globals()['CH']=L; h.parts=parts; h.s=Song(q['bpm'],b,seed); h.w=q['swing']; h.bars=b; h.o=0; h.e=b-4
        h.a1=4; h.a2=12 if q['form']=='MAAB' else None; h.b=20 if h.a2 else 12
    def p(h,bus,k,seq,bar=0,tr=0,**o): Home.p(h,bus,k,seq,bar,tr+h.key,**o)
    def lay(h,f,*a,**o):
        """one of race-day-maps.py's own players (a pan, a banjo, reeds), in this song's key"""
        o['tr']=o.get('tr',0)+h.key; f(h.s,*a,**o)
    @property
    def body(h): return R8(4,h.e)
    @property
    def all(h): return R8(0,h.bars)
def sea(n,every,seed=5,hz=(300,2600)):
    """waves that come in and run out, whole ones only, so the loop has no seam"""
    r=np.random.default_rng(seed); t=np.arange(n)/n; k=max(1,int(round(n/SR/every))); out=np.zeros((n,2)); f=np.fft.rfftfreq(n,1/SR)
    for c in range(2):
        y=np.fft.irfft(np.fft.rfft(r.normal(0,1,n))*np.exp(-((np.log2(np.maximum(f,1))-np.log2(np.sqrt(hz[0]*hz[1])))/1.7)**2),n); u=(t*k+c*.06)%1; out[:,c]=y/np.abs(y).max()*np.where(u<.38,(u/.38)**1.8,np.exp(-(u-.38)/.2)*.98+.02)
    return out.astype(np.float32)
def crickets(n,seed=9):
    r=np.random.default_rng(seed); y=np.zeros((n,2)); 
    for f,pan,gap in((4250,-.6,1.05),(4620,.5,1.4),(3980,.1,1.9)):
        k=int(n/SR/gap)
        for i in range(k):
            at=int((i+r.uniform(0,.25))/k*n)
            for j in range(3): t=np.arange(int(.045*SR))/SR; z=np.sin(2*np.pi*f*t)*np.sin(np.pi*t/.045)**2; a=(at+int(j*.062*SR)+np.arange(len(z)))%n; y[a,0]+=z*(1-pan)/2; y[a,1]+=z*(1+pan)/2
    return y.astype(np.float32)
def bed(h,bus,x,g=1): h.s.bus(bus)[:]+=x*g
# ---------------------------------------------------------------- by day
def village():
    """market morning: a clarinet strolls, strings are plucked, a squeezebox opens its window, somebody claps along"""
    h=Place('village',101); d=tools(); s=h.s; A,B=h.A,h.B
    h.p('lead','glock',MO,0,tr=12,v=.5,leg=2.2,rel=.5,g=.8,pan=.2); h.p('lead2','vlp',MO,0,v=.85,leg=1.3,rel=.2,pan=-.15)
    h.p('lead','clas',A,4,tr=12,v=.85,leg=1,rel=.05); h.p('lead','cla',A,4,tr=12,v=.7,leg=.9,rel=.07,early=.02,g=.75)
    h.p('lead','flu',A,12,tr=12,v=.75,leg=.95,rel=.1,early=.02,g=.9); h.p('lead2','vlp',A,12,v=.9,leg=1.2,rel=.2,pan=-.25); h.p('second','cla',below(A,5),12,tr=12,v=.6,leg=.9,rel=.08,early=.02,pan=.3)
    h.lay(reed,'lead',B,20,g=.8,pan=.05,kind='box'); h.p('second','vln',below(B),20,v=.5,rel=.2,early=.05,att=.04,pan=-.3); h.p('lead2','glock',B,20,tr=12,v=.35,leg=2,rel=.5,g=.6,pan=.35)
    h.p('lead','cla',MO,28,tr=12,v=.85,leg=.95,rel=.1,early=.02); h.lay(reed,'lead2',MO,28,g=.7,pan=.3,kind='box'); h.p('second','vln',MO,28,tr=12,v=.6,rel=.2,early=.05,att=.03,pan=-.3)
    h.comp('comp','stk',h.body+R8(28,32),(1,3),base=60,v=.75,leg=.5); h.comp('comp','stk',R8(12,32),(1.5,2.5,3.5),base=60,v=.55,leg=.35,g=.6); h.arp('comp2','vap',R8(4,28),(0,2,1,2,0,2,1,2),v=.6,leg=1.1,pan=-.35,g=.8); h.hold('pad','vla',R8(12,32),n=2,g=.9)
    h.bass('cbp',h.body+R8(28,32),[(0,'r',1.2),(2,'5',1.2),(3.5,'n',.4)],v=.75,leg=1,rel=.1); h.bass('cbp',[2,3],[(0,'r',1.5)],v=.6)
    h.pat('kick',d['k'],'x.......x.....o.',R8(4,32),.5); h.pat('wood',d['wb'],'x..x..x...x.x...',R8(4,28),.4,pan=.4); h.pat('hat',d['shk'],'x.xxx.xxx.xxx.xx',R8(4,32),.45,pan=-.3); h.pat('snare',d['rim'],'....x.......x...',R8(12,32),.35,pan=.1); h.pat('hands',d['sc'],'....x.......x.x.',R8(20,32),.55,pan=-.15)
    for b in(3,11,19,27): s.hit('fx',d['bt'],b*4+3,.5,.5,.3)
    h.p('spark','glock',[('G5',.25),('C6',.25),('E6',1)],31+2.25/4,v=.4,leg=3,rel=.6,pan=.3)
    return done(h,dict(comp=(-8,-11,[(150,-8),(700,0),(3000,0),(9000,-3)]),hands=(-12,-11,[(300,-16),(1000,0),(8000,-2)]),snare=(-15,-11,None),wood=(-16,-12,None),hat=(-19,-18,[(500,-24),(2500,0),(12000,-4)]),kick=(-6,-24,MX['kick'][2]),fx=(-14,-7,None),spark=(-14,-7,None)),-19.5,1.2,6200)
def lake():
    """still water: a harp goes round, a flute over it, strings like mist, small waves on the stones"""
    h=Place('lake',102); d=tools(); s=h.s; A,B=h.A,h.B
    h.p('lead','oca',MO,0,v=.7,leg=1,rel=.2,early=.03); h.p('lead2','vib',MO,0,v=.45,leg=1.9,rel=.7,pan=.25,g=.7)
    h.p('lead','flu',A,4,v=.7,leg=1,rel=.2,early=.04,vib=.4); h.p('lead','flu',B,12,tr=0,v=.75,leg=1,rel=.2,early=.04,vib=.4); h.p('second','cla',below(B,5),12,v=.45,rel=.25,early=.04,att=.04,pan=-.25)
    h.p('lead2','vib',A,4,v=.35,leg=2,rel=.8,pan=.3,g=.5); h.p('lead','flu',MO,20,tr=0,v=.8,leg=1,rel=.2,early=.04); h.p('second','oca',below(MO),20,v=.6,rel=.2,early=.03,pan=.25); h.p('lead2','glock',MO,20,tr=12,v=.3,leg=2.5,rel=.8,pan=.35,g=.5)
    h.arp('comp','harp',R8(0,18)+R8(20,24),(0,1,2,3,4,3,2,1),base=53,v=.6,leg=2.6,rel=.6,pan=.2); h.p('comp','harp',[(m,.25) for m in('C4','E4','G4','C5','E5','G5','C6','E6')]+[(m,.25) for m in('D6','B5','G5','D5','B4','G4','D4','B3')]+[('C4',.5),('G4',.5),('E5',.5),('C5',.5)],18,v=.6,leg=3,rel=.7,pan=.2); h.p('comp','harp',[('G4',.5),('B4',.5),('D5',.5),('G5',.5)],19.5,v=.5,leg=3,rel=.7,pan=.2)
    h.hold('pad','vla',R8(2,24),base=57,n=2,v=.45,att=.35,rel=.8); h.hold('pad','vln',R8(12,24),base=69,n=2,v=.35,att=.4,rel=.8,g=.6,pan=-.3); h.hold('pad','vc',R8(4,24),base=45,n=1,v=.5,att=.25,rel=.6)
    h.bass('cbp',R8(4,24),[(0,'r',2.6),(3,'5',.9)],v=.5,leg=1.1,rel=.3)
    h.pat('spark',d['tri'],'x...............',[0,4,8,12,16,20],.35,pan=.4); h.pat('hands',d['fd'],'x.......o.......',R8(12,24),.3,pan=-.2)
    for b in(3,11,19): s.hit('fx2',d['chm'],b*4+2,.4,.5,-.3)
    bed(h,'fx',sea(s.n,6,5,(500,3800)))
    return done(h,dict(fx=(-17,-30,None),fx2=(-17,-6,None),spark=(-19,-6,None),hands=(-14,-9,[(50,-2),(120,2),(2000,0)]),lead=(1,-6,[(180,-10),(700,0),(3000,0),(9000,-5)]),comp=(-4,-8,[(120,-6),(700,0),(4000,0)]),pad=(-6,-7,[(130,-5),(800,0),(5000,-4)])),-20,2.4,5000)
def gallop(h,bars,g=1,base=60):
    """strings that run up the hill"""
    for b in bars:
        for i in range(4):
            c=CH[b][int(i>=2)]; t=tr3(c,base)
            for o,(dt,a) in enumerate(((0,1),(.5,.7),(.75,.8))): h.p('comp','vlns',[(t[(i+o)%3],.25)],b+(i+dt)/4,v=.8*a,leg=.9,rel=.06,g=g,pan=-.3); h.p('comp','vcs',[(t[0]-12,.25)],b+(i+dt)/4,v=.75*a,leg=.9,rel=.06,g=g*.9,pan=.3)
def mountain():
    """the way up: horns call, strings run, a choir where the clouds end, bells and kettledrums at the top"""
    h=Place('mountain',103); d=tools(); s=h.s; A,B=h.A,h.B; k=h.key
    h.p('lead','hn',MO,0,v=.7,leg=.98,rel=.15,early=.03); h.arp('comp2','harp',R8(0,4)+R8(12,24),(0,1,2,3,4,3,2,1),v=.6,leg=2,rel=.4)
    h.p('lead','hn',A,4,v=.85,leg=.97,rel=.12,early=.03); h.p('second','vla',A,4,v=.55,rel=.2,early=.04,att=.03,pan=-.2)
    h.p('lead','vln',B,12,v=.8,rel=.2,early=.05,att=.03,pan=-.15); h.p('lead2','flu',B,12,v=.7,rel=.15,early=.03,pan=.25); h.p('second','hn',below(B,5),12,v=.6,rel=.15,early=.03,pan=.2)
    h.p('lead','tpt',MO,20,v=.85,leg=.96,rel=.1,early=.02,pan=.1); h.p('lead','hn',MO,20,v=.9,leg=.98,rel=.12,early=.03,pan=-.2); h.p('lead2','vln',MO,20,tr=12,v=.7,rel=.2,early=.05,pan=-.3)
    gallop(h,R8(4,12),.9); gallop(h,R8(16,24)); h.hold('pad','vc',h.all,base=48,n=2,v=.5,att=.12,rel=.4)
    for b in R8(12,24):
        for (q,t,l) in ([(CH[b][0],0,4)] if CH[b][0]==CH[b][1] else [(CH[b][0],0,2),(CH[b][1],2,2)]):
            for m in tr3(q,60): s.put('choir',aah(m+k,l*s.beat*1.04),b*4+t,1,0)
    h.hold('horn','tb',R8(20,24),base=48,n=2,v=.6,att=.04,rel=.2); h.bass('cbp',h.body+R8(20,24),[(0,'r',1.8),(2,'r',1.8)],v=.7,leg=1.1,rel=.2)
    for b in R8(4,24):
        r=rt(CH[b][0])+k; r=r if r>=41 else r+12; timp(s,'kick',r,b*4,.55 if b<12 else .75)
        if b>=16: timp(s,'kick',r,b*4+2.5,.4); timp(s,'kick',r,b*4+3,.5)
    for b in(12,16,20): s.hit('crash',d['c'] if b<20 else CLASH(),b*4,.6,.9); 
    for b in(11,19): s.hit('fx',d['cs'],b*4+(4-2/s.beat if 0 else .6),.6,.9)
    h.p('spark','tub',[('C5',4),('G4',4),('F4',2),('G4',2),('C5',4)],20,v=.6,leg=1.5,rel=1,g=.8,pan=.25); h.pat('hat',d['tri'],'x.......x.......',R8(12,24),.35,pan=.4)
    return done(h,dict(choir=(-6,-4,[(150,-10),(600,0),(4000,0)]),kick=(-7,-14,[(50,0),(90,2),(300,-2),(3000,0)]),comp=(-9,-10,None),crash=(-17,-8,MX['crash'][2]),fx=(-14,-8,None),spark=(-13,-5,None),hat=(-21,-8,None),horn=(-9,-9,MX['horn'][2]),lead=(1,-7,[(120,-6),(500,0),(3000,0),(9000,-4)])),-19,2.2,6000,[(0,-2),(4,-1.5),(12,-.5),(20,.6)])
def harvest():
    """a dance in the woolshed: a fiddle, a banjo, a squeezebox, boots on the boards"""
    h=Place('harvest',104); d=tools(); s=h.s; A,B=h.A,h.B
    h.lay(reed,'lead2',MO,0,g=.9,kind='harp',tr=12); h.p('comp','stk',[(None,2)]+[(('G3','C4','E4'),2)],0,v=.5)
    h.p('lead','fid',A,4,v=.85,leg=.95,rel=.06,early=.015); h.p('lead','fid',A,12,v=.9,leg=.95,rel=.06,early=.015,pan=-.1); h.p('lead2','pic' if 0 else 'flu',A,12,tr=12,v=.7,leg=.9,rel=.06,early=.02,pan=.3,g=.7); h.p('second','cla',below(A),12,tr=12,v=.6,leg=.9,rel=.06,early=.02,pan=.25)
    h.lay(reed,'lead',B,20,g=.95,kind='box',tr=0); h.p('second','fid',below(B),20,v=.6,leg=.98,rel=.1,early=.02,pan=-.3); h.p('lead','fid',MO,28,tr=12,v=.9,leg=.95,rel=.08,early=.015); h.lay(reed,'lead2',MO,28,g=.8,pan=.25,kind='box',tr=12)
    roll_=(0,2,1,3,2,0,1,2)
    for b in R8(2,32):
        L=[]
        for i,q in enumerate(roll_): t=tr3(CH[b][int(i>=4)],60); L.append((t[q%3]+12*(q//3),.5,1 if i%4==0 else .75))
        h.lay(pluck,'comp',L,b,kind='banjo',pan=-.3)
    h.comp('comp2','stk',R8(4,32),(1,3),base=55,v=.85,leg=.4,pan=.35)
    h.bass('cbp',R8(3,32),[(0,'r',.9),(2,'5',.9)],v=.9,leg=.9,rel=.06); h.bass('cbp',[11,19,27],[(3,'n',.8)],v=.8)
    h.pat('kick',d['caj'],'x.......x.......',R8(4,32),.75); h.pat('hands',d['sld'],'..x...x...x...x.',R8(12,32),.35,pan=.3); h.pat('claps',d['cl'],'....x.......x...',R8(12,20)+R8(28,32),.6); h.pat('hat',d['sh'],'o.xoo.xoo.xoo.xo',R8(4,32),.4,pan=.3); h.pat('claps',d['cl'],'....x.......x.xx',[27],.7)
    s.hit('snare',d['s2'],16,.4); h.pat('snare',d['s2'],'..o.x.o...o.x.oo',R8(20,32),.3)
    return done(h,dict(claps=(-12,-11,[(300,-18),(1000,0),(9000,-2)]),comp=(-7,-13,[(150,-10),(500,0),(3000,1),(9000,-3)]),comp2=(-11,-12,None),hands=(-17,-12,None),hat=(-20,-18,[(500,-24),(2500,0),(12000,-4)]),kick=(-5,-20,[(50,0),(90,2),(300,-2),(3000,1)]),snare=(-15,-13,None),lead=(1.5,-10,[(180,-10),(700,0),(3000,-1),(9000,-4)])),-19,.8,6500)
def circuit():
    """a warm up lap: clean guitars, a running bass, brass at the grandstand, hands in the air"""
    h=Place('circuit',105); d=tools(); s=h.s; A,B=h.A,h.B
    h.p('lead','gtc',MO,0,v=.9,leg=1.05,rel=.06); h.p('lead','gtc',A,4,v=.95,leg=.95,rel=.05); h.p('lead2','clv',A,4,v=.7,leg=.8,rel=.05,pan=.3,g=.8)
    h.p('lead','gtc',A,12,v=.95,leg=.95,rel=.05,pan=-.1); h.p('lead2','tpts',A,12,v=.8,leg=.9,rel=.05,pan=.2); h.p('second','gtc',below(A),12,v=.8,leg=.9,rel=.05,pan=-.3)
    h.p('lead','tpt',B,20,v=.88,leg=.93,rel=.07,early=.01); h.p('second','tb',below(B,5),20,v=.7,leg=.93,rel=.07,early=.02,pan=.3); h.p('lead2','fm',B,20,v=.6,leg=.9,rel=.1,pan=-.3)
    h.p('lead','tpt',MO,28,v=.92,leg=.93,rel=.07,early=.01,pan=.1); h.p('lead','gtc',MO,28,tr=12,v=.95,leg=1,rel=.05,pan=-.15); h.p('second','hn',below(MO),28,v=.7,rel=.1,early=.03,pan=.3)
    h.comp('comp','gtc',R8(2,32),(.5,1.5,2.5,3.5),base=60,v=.8,leg=.6,rel=.03,pan=.4); h.comp('comp2','clv',R8(12,32),(0,.75,1.5,2,2.75,3.5),base=60,v=.65,leg=.45,rel=.04,pan=-.4); h.hold('pad','fm',R8(20,32),base=60,v=.4,g=.8)
    h.bass('bass',R8(2,32),[(t,('r','r','o','r','5','r','o','n')[i],.5) for i,t in enumerate((0,.5,1,1.5,2,2.5,3,3.5))],v=.85,leg=.8,rel=.04)
    h.pat('hat',d['h'],'x.x.x.x.x.x.x.x.',[2,3],.5,pan=.3); h.pat('kick',d['k'],'X.....x.X.x.....',R8(4,32),.85); h.pat('snare',d['s'],'....X.......X...',R8(4,32),.75); h.pat('hat',d['h'],'x.xxx.xxx.xxx.xx',R8(4,32),.55,pan=.3); h.pat('hands',d['ta'],'..x...x...x...x.',R8(12,32),.4,pan=-.35); h.pat('claps',d['cl'],'....X.......X...',R8(20,32),.7)
    for b in(3,11,19,27): h.pat('toms',d['t1'],'........x.x.....',[b],.75,pan=-.3); h.pat('toms',d['t3'],'............x.x.',[b],.8,pan=.2)
    for b in(4,12,20,28): s.hit('crash',d['c'],b*4,.75)
    for b in R8(12,20)[1::2]: h.p('horn','tpts',[(tr3(CH[b][1],64),.25),(None,.25),(tr3(CH[b][1],64),.5)],b+3/4,v=.85,pan=-.2); h.p('horn','tbs',[(tr3(CH[b][1],52)[:2],.25),(None,.25),(tr3(CH[b][1],52)[:2],.5)],b+3/4,v=.85,pan=.25)
    return done(h,dict(claps=(-10,-12,[(300,-20),(1000,0),(9000,-2)]),kick=(-1.5,-26,[(40,0),(70,3),(250,-3),(2000,2),(4000,4)]),snare=(-5,-14,[(150,-4),(4000,1)]),hands=(-17,-14,None),toms=(-7,-13,None),comp=(-8,-13,[(150,-14),(700,0),(3000,1),(9000,-3)]),comp2=(-11,-13,None),horn=(-7,-10,[(120,-10),(600,0),(5000,0)]),lead=(1.5,-10,[(150,-10),(600,0),(2500,1),(8000,-3)])),-18.5,.7,7000)
def beach():
    """salt and sunshine: a steel pan, a marimba, a small guitar, hand drums, and the sea"""
    h=Place('beach',106); d=tools(); s=h.s; A,B=h.A,h.B
    h.lay(pan_,MO,0,bus='lead',pos=0,tr=0); h.lay(pan_,A,4,bus='lead',pos=-.05); h.p('lead2','mar',A,4,v=.7,leg=1.2,rel=.2,pan=.3,g=.7)
    h.p('lead','flu',B,12,v=.8,leg=.96,rel=.1,early=.02); h.p('second','mar',below(B),12,v=.75,leg=1.2,rel=.2,pan=-.3); h.lay(pan_,B,12,bus='lead2',pos=.3,g=.6)
    h.lay(pan_,MO,20,bus='lead',pos=-.1,tr=0); h.p('lead2','flu',MO,20,tr=12,v=.75,rel=.1,early=.02,pan=.25); h.p('second','mar',below(MO),20,v=.8,leg=1.2,rel=.2,pan=-.3)
    for b in R8(2,24):
        for t in(0,.75,1.5,2,2.75,3.5): h.p('comp','stk',[(tr3(CH[b][int(t>=2)],64),.5)],b+t/4,v=.7 if t in(0,2) else .55,leg=.7,rel=.05,pan=.3,g=1 if t in(0,2) else .8)
    h.arp('comp2','mar',R8(4,24),(0,None,2,1,None,2,3,2),base=52,v=.6,leg=1.1,pan=-.3); h.hold('pad','vla',R8(12,24),n=2,v=.45,att=.12)
    h.bass('bass',R8(3,24),[(0,'r',1),(1.5,'5',.5),(2,'o',.8),(3,'5',.5),(3.5,'r',.5)],v=.75,leg=.85,rel=.06)
    h.pat('hands',d['co'],'x..x..x...x.x...',R8(4,24),.6,pan=-.3); h.pat('hands',d['qn'],'......x......xx.',R8(4,24),.55,pan=.3); h.pat('hat',d['shk'],'x.xxx.xxx.xxx.xx',R8(2,24),.45,pan=.35); h.pat('kick',d['k'],'x.......x.....x.',R8(4,24),.55); h.pat('wood',d['clv'],'x..x..x...x.x...',R8(12,24),.35,pan=-.4); h.pat('snare',d['rim'],'....x.......x...',R8(4,24),.35)
    bed(h,'fx',sea(s.n,6.5,7))
    return done(h,dict(fx=(-13,-30,None),hands=(-9,-12,MX['hands'][2]),wood=(-17,-12,None),hat=(-19,-18,None),snare=(-16,-12,None),kick=(-5,-24,MX['kick'][2]),comp=(-8,-12,[(150,-10),(700,0),(3000,0),(9000,-3)]),comp2=(-9,-11,None),lead=(1.5,-8,[(180,-10),(700,0),(3000,0),(9000,-3)])),-19,1.1,6500)
# ---------------------------------------------------------------- by night: the same bars, a few quiet players
def night(name,seed,one,two,low=0,bed_=None,extra=None,seconds=2.2,mix=None,shape=(0,None,2,None,3,None,2,1)):
    """one: who has the tune (instrument, transposed by), two: who has the middle"""
    h=Place(name,seed); s=h.s; q=[(MO,0,one)]+[(h.A,h.a1,one)]+([(h.A,h.a2,two)] if h.a2 else [])+[(h.B,h.b,two if not h.a2 else one),(MO,h.e,one)]
    for (S_,b,(k,tr)) in q: h.p('lead',k,S_,b,tr=tr,v=.55,leg=1.7 if k in STRUCK else 1,rel=.6 if k in STRUCK else .2,early=0 if k in STRUCK else .04,att=0 if k in STRUCK else .03,human=.008)
    h.arp('comp','harp',h.all,shape,base=55,v=.45,leg=2.6,rel=.6,pan=.25); h.hold('pad','vla',R8(2,h.bars),base=57,n=2,v=.35,att=.4,rel=.8); h.hold('pad','vc',R8(4,h.bars),base=45,n=1,v=.4,att=.3,rel=.7)
    h.bass('cbp',R8(4,h.bars),[(0,'r',2.6)],v=.42,leg=1.15,rel=.35); d=tools()
    for b in h.all[3::4]: s.hit('spark',d['tri'],b*4+2,.3,.8,.35)
    if bed_ is not None: bed(h,'fx',bed_(s.n))
    if extra: extra(h,d)
    return done(h,dict(dict(lead=(0,-5,[(150,-8),(600,0),(2500,-2),(7000,-9)]),comp=(-5,-7,[(120,-6),(700,0),(4000,-3)]),pad=(-6,-6,[(130,-5),(800,0),(4000,-6)]),spark=(-20,-5,None),fx=(-22,-30,None),bass=(-3,-20,MX['bass'][2])),**(mix or {})),-21.5,seconds,3800)
STRUCK=('vib','vih','glock','kal','kak','mar','fm','harp','pno','chime')
NIGHT=dict(
 village=lambda: night('village',201,('vib',0),('cla',0),bed_=crickets),
 lake=lambda: night('lake',202,('vib',0),('oca',0),bed_=lambda n: sea(n,8,15,(400,2600))),
 mountain=lambda: night('mountain',203,('vib',0),('flu',0),extra=lambda h,d: [s_put(h,b) for b in R8(12,24)],seconds=2.8,mix=dict(choir=(-9,-3,[(150,-10),(600,0),(3000,-3)]))),
 harvest=lambda: night('harvest',204,('fm',0),('cla',0),bed_=crickets,shape=(0,None,1,None,2,None,1,None)),
 circuit=lambda: night('circuit',205,('fm',0),('vib',0),extra=lambda h,d: h.pat('hat',d['shk'],'o...x...o...x...',R8(4,32),.3,pan=.3),mix=dict(hat=(-20,-16,None)),shape=(0,None,1,None,2,None,1,None)),
 beach=lambda: night('beach',206,('kal',0),('vib',0),bed_=lambda n: sea(n,7.5,17,(250,2000)),mix=dict(fx=(-16,-30,None))))
def s_put(h,b):
    for (q,t,l) in ([(CH[b][0],0,4)] if CH[b][0]==CH[b][1] else [(CH[b][0],0,2),(CH[b][1],2,2)]):
        for m in tr3(q,60): h.s.put('choir',aah(m+h.key,l*h.s.beat*1.04),b*4+t,1,0)
DAY=dict(village=village,lake=lake,mountain=mountain,harvest=harvest,circuit=circuit,beach=beach)
def run():
    want=sys.argv[1:]
    for k in DAY:
        for tail,f,rate in(('',DAY[k],'80k'),('-n',NIGHT[k],'64k')):
            n='ow-'+k+tail
            if want and n not in want: continue
            s,x=f(); loopfile(n,x,rate); print(n,s.bpm,'a minute,',round(s.n/SR,3),'s; loudness, peak, range:',lufs(x),flush=True)
            if os.environ.get('STEMS'): np.savez(os.environ['STEMS']+n,x=x,**{a:b.astype(np.float16) for a,b in s.stems.items()})
if __name__=='__main__': run()
