# Music for Fast & Victorious and Stamp the Word, drawn from scratch:
# python3 tools/game-music.py [outdir] [name ...]
# The same instruments as Impostor's (tools/tune_kit.py), so the three games
# sound like one house. All of it uses the seven notes of C, like the games'
# own sounds (sfx.js), so a chime never rubs against the music.
# People type and read Scripture over this for minutes: no tune that nags, a
# few notes and then a rest, and never the same few notes twice running.
import tune_kit as K
from tune_kit import *
if len(sys.argv)<2: K.OUT=OUT
WANT=sys.argv[2:]
bank={}
def pl(n,d,bright=2200,damp=.994):   # three takes of every plucked note, used in turn
    k=(n,d,bright,damp)
    if k not in bank: bank[k]=[0]+[pluck(hz(n) if isinstance(n,str) else n,d,bright,damp) for _ in range(3)]
    b=bank[k]; b[0]=b[0]%3+1; return b[b[0]]
def up(n,o): return n[:-1]+str(int(n[-1])+o)
TRIAD={'Am':('A','C','E'),'F':('F','A','C'),'G':('G','B','D'),'C':('C','E','G'),'Dm':('D','F','A'),'Em':('E','G','B')}
def low(ch): r=TRIAD[ch][0]; return r+('2' if r in 'EFGAB' else '3')
def fifth(ch): r=low(ch); return hz(r)*1.5 if ch!='B' else hz(r)
def pad(ch,o=3):   # close voices around middle C, whichever turn of the chord lies there
    return [n+str(o if n in 'EFGAB' else o+1) for n in TRIAD[ch]]
def lay(m,ch,at,d,g,dark=1000,o=3,swell=.6): add(m,strings([hz(n) for n in pad(ch,o)],d+1.2,dark,[(0,0),(swell,.85),(d-.2,1),(d+1.2,0)]),at,g)
def tune(m,notes,B,g,d=1.5,trem=4.6,hard=.42):
    for b,n,v in notes: add(m,vibe(hz(n),d,trem,hard),b*B,g*v)
def want(n): return not WANT or n in WANT

# ── Fast & Victorious ──
# On the road: 135 beats a minute, 32 bars, 512/9 s. The bass runs in quavers
# and jumps an octave where the road bends; snaps on two and four.
ROAD=['Am','Am','F','G', 'Am','C','F','G', 'Dm','Am','F','G', 'Am','C','Dm','Em',
      'F','G','Am','Am', 'F','C','Dm','G', 'Am','Am','F','G', 'C','G','F','Em']
RUN=[(0,'r',1.),(1,'r',.62),(2,'o',.8),(3,'r',.6),(4,'f',.86),(5,'r',.6),(6,'o',.84),(7,'f',.62)]
ALT=[(0,'r',1.),(1,'r',.62),(2,'r',.66),(3,'o',.84),(4,'r',.7),(5,'f',.74),(6,'o',.84),(7,'o',.6)]
def road(m,B,bars,last=False):
    for b,ch in enumerate(bars):
        t0=b*4*B; r=hz(low(ch)); P={'r':r,'o':r*2,'f':r*1.5}
        for s,w,v in (ALT if b%4==3 else RUN): add(m,pl(P[w],.42,2500,.99),t0+s*B/2,.74*v)
        for s in ((0,1,2,3) if last else (0,2)): add(m,kick(),t0+s*B,.62 if s%2==0 else .42)
        if not last: add(m,kick(110,50,.2,22,.1),t0+3.5*B,.26)
        for s in (1,3): add(m,snap(),t0+s*B,.34 if s==3 else .28)
        for s in range(8): add(m,brush(.09),t0+(s*B/2),(.10 if s%2 else .05)*(1.35 if last else 1))
        ns=[hz(n) for n in pad(ch)]
        for s,v in (((1.5,.8),(2.5,.5)) if b%2==0 else ((.5,.55),(1.5,.8),(3.5,.6))):   # short chords off the beat, like a horn far ahead
            add(m,strings(ns,.24,1900,[(0,0),(.012,1),(.10,.55),(.24,0)]),t0+s*B,.42*v)
if want('fv-race'):
    K.reseed(21); bank.clear(); B=4/9; m=np.zeros(128*19600); road(m,B,ROAD)
    for b in range(0,32,2): lay(m,ROAD[b],b*4*B,8*B if ROAD[b]==ROAD[b+1] else 4*B,.26,800); (ROAD[b]!=ROAD[b+1]) and lay(m,ROAD[b+1],(b+1)*4*B,4*B,.26,800,swell=.3)
    # the call that says which game this is (first bar), and answers that change
    tune(m,[(0,'E5',1),(.5,'A5',.9),(1.5,'G5',.8),(2,'E5',.8), (12,'D5',.8),(12.5,'G5',.8),(13.5,'E5',.7), (22,'C5',.6),(23,'D5',.6),
            (32,'D5',.8),(32.5,'A5',.8),(33.5,'F5',.7),(34,'D5',.7), (45,'D5',.6),(46,'B4',.6),
            (64,'A4',.7),(65,'C5',.7),(66,'F5',.8),(68,'D5',.7),(69,'G5',.7), (78,'E5',.6), (86,'G5',.6),(87,'E5',.6),(92,'D5',.7),(93,'B4',.7),
            (96,'E5',1),(96.5,'A5',.9),(97.5,'G5',.8),(98,'E5',.8), (108,'D5',.7),(108.5,'G5',.7),(109.5,'B4',.6), (118,'C5',.6)],B,.24,1.1)
    loopfile('fv-race',wetloop(m,.7,.16,3600),.70,1.6)
# Somebody is on the last stretch: the same road and speed, so it can take over
# on the beat. A drum on every beat, strings an octave up that climb, and a
# quick plucked figure on top.
LAST=['Am','Am','F','G','Am','C','F','G','F','G','Am','C','F','G','Dm','G']
if want('fv-last'):
    K.reseed(22); bank.clear(); B=4/9; m=np.zeros(64*19600); road(m,B,LAST,True)
    for b,ch in enumerate(LAST):
        lay(m,ch,b*4*B,4*B,.30+.02*(b%8),1300,4,.25); ns=pad(ch,4); top=[ns[0],ns[1],ns[2],ns[1]]
        for s in range(16): add(m,pl(top[s%4] if s%8<6 else up(ns[0],1),.2,3600,.98),b*4*B+s*B/4,(.20 if s%4==0 else .11)*(1+.04*(b%8)))
    tune(m,[(0,'E5',1),(.5,'A5',1),(1.5,'C6',.8),(8,'A5',.8),(9,'C6',.8),(12,'B5',.8),(13,'G5',.7),(16,'E5',.8),(17.5,'A5',.8),(20,'G5',.8),(24,'A5',.8),(28,'B5',.8),
            (32,'C6',.8),(33.5,'A5',.7),(36,'D6',.8),(37.5,'B5',.7),(40,'E6',.7),(44,'G5',.7),(48,'A5',.7),(49,'C6',.7),(52,'B5',.7),(56,'F5',.7),(57,'A5',.7),(60,'D6',.7),(61,'B5',.7)],B,.26,1.0)
    loopfile('fv-last',wetloop(m,.7,.16,3800),.70,1.5)
# The garage: before the race, and after it. 90 beats a minute, 24 bars, 64 s;
# engines cold, the call of the race whistled slowly.
PIT=['F','C','Am','G', 'F','C','Dm','G', 'Am','Em','F','C', 'Dm','Am','F','G', 'F','C','Am','G', 'F','G','C','C']
if want('fv-pit'):
    K.reseed(23); bank.clear(); B=2/3; m=np.zeros(96*29400)
    for b,ch in enumerate(PIT):
        t0=b*4*B; r=hz(low(ch))
        for s,f,v in ((0,1,1.),(1.66,1,.5),(2,1.5,.75),(3,2,.6),(3.66,1.5,.42)): add(m,pl(r*f,.9),t0+s*B,.74*v)
        add(m,kick(),t0,.40); add(m,kick(),t0+2.66*B,.24)
        for s in (1,3): add(m,snap(),t0+s*B,.26); add(m,brush(.14),t0+(s+.66)*B,.10)
        lay(m,ch,t0,4*B,.40,1050,3,.5)
        for i,s in enumerate((.66,1.66,2.66)): add(m,pl(pad(ch,4 if b%4>1 else 3)[i],.6,2800,.988),t0+s*B,.13)
    tune(m,[(0,'A4',.8),(2,'C5',.8),(3,'F5',.8),(4,'E5',.9), (12,'D5',.8),(14,'G5',.7), (24,'F5',.8),(26,'A5',.7),(28,'G5',.8),(30,'D5',.7),
            (32,'E5',.9),(33.66,'A5',.8),(36,'G5',.8),(37.66,'E5',.7), (44,'C5',.7),(46,'E5',.7), (56,'A4',.7),(58,'C5',.7),(60,'D5',.8),(62,'B4',.7),
            (66,'C5',.8),(67,'F5',.8),(68,'G5',.8), (78,'B4',.6), (80,'A5',.8),(82,'F5',.7),(84,'D5',.7),(86,'G5',.7),(88,'E5',.9)],B,.26,2.0,4.4,.36)
    loopfile('fv-pit',wetloop(m,1.3,.26,3400),.70,1.9)

# ── Stamp the Word ──
# At the desk: 100 beats a minute, 32 bars, 76.8 s. The stamp comes down on
# one and three, low and soft so it is never taken for a player's own; the
# ink pad answers on two and four; plucked chords walk between.
def press(): t=T(.24); return fade(np.sin(2*np.pi*np.cumsum(66+74*np.exp(-t*40))/SR)*np.exp(-t*17)+.5*lp(R.standard_normal(len(t)),420)*np.exp(-t*46)+.16*bp(R.standard_normal(len(t)),500,1200)*np.exp(-t*90))
def ink(): t=T(.12); return fade(bp(R.standard_normal(len(t)),1600,4200)*np.exp(-t*42)*np.minimum(t/.008,1))
DESK=['C','Am','F','G', 'C','Em','F','G', 'Am','F','C','G', 'F','Em','Dm','G', 'C','Am','F','G', 'Am','Em','F','C', 'Dm','F','C','G', 'F','G','C','C']
if want('st-desk'):
    K.reseed(31); bank.clear(); B=.6; m=np.zeros(128*26460)
    for b,ch in enumerate(DESK):
        t0=b*4*B; r=hz(low(ch)); ns=pad(ch); hi=pad(ch,4)
        add(m,press(),t0,.62); add(m,press(),t0+2*B,.50); (b%4==3) and add(m,press(),t0+3.5*B,.26)
        add(m,ink(),t0+B,.17); add(m,ink(),t0+3*B,.20)
        for s,f,v in ((0,1,1.),(1.5,1,.45),(2,1.5,.8),(3,1,.5)): add(m,pl(r*f,.85,1800),t0+s*B,.70*v)
        walk=[(.5,ns[1]),(1,ns[2]),(1.5,hi[0]),(2.5,ns[2]),(3,ns[1]),(3.5,hi[0])] if b%2==0 else [(.5,ns[2]),(1.5,ns[1]),(2.5,hi[0]),(3,ns[2])]
        for s,n in walk: add(m,pl(n,.75,2600,.991),t0+s*B,.25)
        lay(m,ch,t0,4*B,.40,950,3,.7)
    tune(m,[(0,'G5',1),(1,'E5',.8),(2,'C5',.9), (14,'D5',.7),(15,'B4',.6), (18,'E5',.7),(20,'G5',.7), (34,'C5',.7),(35,'E5',.7),(40,'E5',.7),(44,'D5',.7),
            (48,'A4',.7),(50,'C5',.7), (60,'B4',.6), (64,'G5',.9),(65,'E5',.8),(66,'C5',.8), (76,'D5',.6),(78,'G5',.6), (84,'G5',.6),(90,'A5',.6),(92,'G5',.7),
            (98,'F5',.6),(100,'A4',.6),(104,'E5',.7), (112,'A4',.6),(114,'C5',.7),(116,'D5',.7),(118,'B4',.6),(120,'C5',.9)],B,.22,1.9,4.2,.34)
    loopfile('st-desk',wetloop(m,1.0,.22,3300),.70,2.0)
# The desk before and after: 75 beats a minute, 20 bars, 64 s. One stamp a bar.
TEA=['F','C','Dm','Am', 'F','C','G','G', 'Am','F','C','G', 'F','Em','Dm','G', 'F','G','C','C']
if want('st-tea'):
    K.reseed(32); bank.clear(); B=.8; m=np.zeros(80*35280)
    for b,ch in enumerate(TEA):
        t0=b*4*B; r=hz(low(ch)); ns=pad(ch); hi=pad(ch,4)
        add(m,press(),t0,.46); add(m,ink(),t0+2*B,.13)
        for s,f,v in ((0,1,1.),(2,1.5,.7),(3.5,1,.36)): add(m,pl(r*f,1.3,1700),t0+s*B,.66*v)
        for s,n in [(.5,ns[1]),(1,ns[2]),(1.5,hi[0]),(2.5,hi[1] if b%2 else ns[2]),(3,hi[0])]: add(m,pl(n,1.1,2400,.992),t0+s*B,.23)
        lay(m,ch,t0,4*B,.50,1000,3,1.0)
    tune(m,[(1,'A4',.7),(2,'C5',.8),(4,'G5',.9),(6,'E5',.8), (13,'C5',.7),(14,'E5',.7), (22,'G5',.7),(24,'D5',.8), (32,'E5',.8),(34,'C5',.7),(36,'A5',.8),(38,'F5',.7),(40,'G5',.8),
            (49,'A4',.7),(50,'C5',.7),(52,'B4',.7), (58,'F5',.7),(60,'D5',.7), (64,'C5',.8),(66,'F5',.8),(68,'D5',.8),(70,'G5',.8),(72,'E5',.9)],B,.24,2.4,4.0,.32)
    loopfile('st-tea',wetloop(m,1.5,.30,3100),.70,2.0)
