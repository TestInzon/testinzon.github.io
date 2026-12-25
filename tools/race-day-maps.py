# Race Day in the colours of a place: the same tune, speed, chords and number of bars
# as fv2-race (150 a minute, 40 bars), played by other instruments, so that the last
# stretch and the picks in Settings go on working. So far one, as a sample for the owner
# (25 Dec 2026); it is not in the game.
#   fv2-race-beach   Beach road: surf guitar with a spring reverb, marimba, a steel pan,
#                    congas, log drums, trumpets in the sun
#   BAND_SAMPLES=/a/folder python3 tools/race-day-maps.py
import os, sys; from band import _I
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'race-day.py')).read(); exec(src[:src.rindex('make({')])
P_=V+'Percussion/'
_I['mar']=Inst(P_+'Marimba',r'Marimba_hit_Outrigger_'+NAME+r'_loud',up=12)
for k in('mar',):
    for m,L in _I[k].z.items():
        for l in L.values():
            for f in l:
                e=pitch(load(f,6),60,4200)-m; TUNE[f]=e if abs(e)<.35 else 0
def perc(pat): return Hits(G(P_+pat),layer=r'_v(\d)_')
def pan_(s,seq,start,tr=0,g=1,pos=.25,bus='pan'):
    """a steel pan from numbers: a note, its octave that blooms a moment later, and a little brightness on top"""
    t0=start*4
    for p,d,*_ in seq:
        if p is not None:
            f=440*2**((midi(p)+tr-69)/12); long=d*s.beat>.45; hits=[0] if not long else list(np.arange(0,d*s.beat-.05,s.beat/4))   # long notes are rolled, as players do
            for j,h in enumerate(hits):
                n=int(.7*SR); t=np.arange(n)/SR; y=np.sin(2*np.pi*f*t+.6*np.sin(2*np.pi*f*t)*np.exp(-t/.05))*np.exp(-t/.22)+.55*np.sin(2*np.pi*2.003*f*t)*np.exp(-t/.16)*(1-np.exp(-t/.02))+.2*np.sin(2*np.pi*3.01*f*t)*np.exp(-t/.07)+.09*np.sin(2*np.pi*4.1*f*t)*np.exp(-t/.04)
                y[:50]*=np.linspace(0,1,50); y=y*(.1 if j==0 else .055+.02*(j%2==0)); s.put(bus,np.stack([y,y],1).astype(np.float32),t0+h/s.beat,g,pos)
        t0+=d
def pick(seq,step=.25):
    """tremolo picking: every note struck over and over, the surf guitar's own trick"""
    o=[]
    for p,d,*_ in seq: o+=[(p,step,1 if i==0 else .82) for i in range(int(round(d/step)))]
    return o
def surf(s,seq,start,tr=0,v=.95,g=1): s.play('surf','gtc',pick(seq),start=start*4,tr=tr,v=v,leg=1.0,rel=.03,human=.003,g=g)
def skank(s,ch,start,g=1,ts=(.5,1.5,2.5,3.5)):
    for i,c in enumerate(ch):
        for t in ts: s.play('clean','gtc',[(tri(c,64),.25)],start=(start+i)*4+t,v=.8,leg=.7,rel=.03,pan=.4,g=g,human=.005)
def roll(s,ch,start,g=1):
    for i,c in enumerate(ch):
        t=tri(c,60); L=[t[0]+12,t[1],t[2],t[0]+12,t[1]+12,t[2],t[0]+12,t[1]]
        for e,m in enumerate(L): s.play('mar','mar',[(m,.5)],start=(start+i)*4+e*.5,v=.8,leg=1,rel=.1,pan=-.35,g=g*(1 if e%3==0 else .75))
def bach(s,ch,start,v=.85):
    for i,c in enumerate(ch):
        r=R[c]-12; r=r if r>=26 else r+12
        for t,m,l in((0,0,1),(1.5,7,.5),(2,12,.5),(2.5,12,.5),(3,7,.5),(3.5,0,.5)): s.play('bass','bass',[(r+m,l)],start=(start+i)*4+t,v=v,leg=.85,rel=.04)
def beachkit(s,d,q,bars,full=1):
    bars=list(bars); s.pat('kick',d['k'],'X..x..x.X..x..x.',bars,.85); s.pat('snare',d['s'],'....X.......X...' if full else '............X...',bars,.8); s.pat('snare',d['s2'],'...x..x...x...xx',bars,.35)
    s.pat('hat',d['h'],'x.X.x.X.x.X.x.X.',bars,.6,pan=.3); s.pat('hat',d['ta'],'xoXoxoXoxoXoxoXo',bars,.38,pan=-.4,g=.8)
    s.pat('perc',q['c'],'x..x..x...x.x...',bars,.8,pan=-.3); s.pat('perc',q['qn'],'..x..x.x.x..x.xx',bars,.75,pan=.35); s.pat('perc',q['cl'],'x..x...x..x.....',bars,.6,pan=.15,g=.7)
    s.hit('crash',d['c'],bars[0]*4,.85,pan=-.3)
def beach():
    s=Song(150,40,15); d=dr(); q=dict(c=perc('Conga-HitN*'),qn=perc('Quinto-HitN*'),tu=perc('Tumba-HitN*'),cl=perc('Claves1*'),lh=perc('LogDrumHi*'),ll=perc('LogDrumLo*'),cb=perc('Cowbell1*'))
    E=['E','E','E','D']
    # 0-3 the wave: surf guitar runs down, drums on the toms
    s.play('surf','gtc',pick([('E4',2),('D4',1),('B3',1),('G3',2),('A3',1),('B3',1),('E3',2),('G3',2),('A3',2),('B3',2)]),start=0,v=.95,leg=1,rel=.03,human=.003); s.pat('toms',d['t3'],'X..x..x.X..x..x.',[0,1,2],.75); s.pat('toms',d['t1'],'............X.x.',[0,1,2],.7,pan=-.3); s.pat('claps',d['cl'],'....X.......X...',[1,2],.8); s.pat('perc',q['c'],'x..x..x...x.x...',[1,2,3],.8,pan=-.3); s.pat('hat',d['ta'],'xoXoxoXoxoXoxoXo',[1,2,3],.4,pan=-.4); bach(s,E[2:],2); fill(s,d,3,2); s.hit('crash',d['c'],0,.9)
    # 4-11 the hook on marimba, the guitar off the beat
    beachkit(s,d,q,range(4,12)); bach(s,CA,4); skank(s,CA,4); s.play('mel','mar',HOOK,start=16,v=.95,leg=1.3,rel=.2,pan=-.05); s.play('mel','mar',HOOK,start=16,tr=12,v=.8,leg=1.2,rel=.15,pan=.1,g=.4); fill(s,d,11,0)
    # 12-19 the surf guitar takes it, steel pan on top
    beachkit(s,d,q,range(12,20)); bach(s,CA,12); skank(s,CA,12,.9); roll(s,CA,12); surf(s,HOOK,12,tr=-12); pan_(s,HOOK,12,g=.9); brass(s,CA,12,[(1.5,),(2.5,3)],g=.8); fill(s,d,19,1); s.hit('fx',d['cs'],19*4,.7)
    # 20-27 trumpets in thirds over the open road
    beachkit(s,d,q,range(20,28)); s.pat('ride',d['r'],'X.x.X.x.X.x.X.x.',range(20,28),.55,pan=-.3); s.pat('claps',d['cl'],'....X.......X...',range(20,28),.75); bach(s,CB,20); skank(s,CB,20,.8,(.5,1.5,2,2.5,3.5)); roll(s,CB,20,1.1); s.play('tpt','tpt',SOAR,start=80,v=.92,early=.01,pan=.2,rel=.08); s.play('tpt','tpt',SOARH,start=80,v=.85,early=.01,pan=-.2,rel=.08); pan_(s,SOAR,20,g=.8); fill(s,d,27,0)
    # 28-31 the break: hands and wood only, marimba low
    BRK=['E','G','E','D']; s.pat('kick',d['k'],'X..x..x...X.....',[28,29,30],.8); s.pat('claps',d['cl'],'....X.......X.x.',[28,29,30,31],.85); s.pat('perc',q['lh'],'x..x..x..x..x.x.',[28,29,30,31],.9,pan=.4); s.pat('perc',q['ll'],'X.....x.X.....x.',[28,29,30,31],.9,pan=-.4); s.pat('perc',q['c'],'x..x..x...x.x...',[28,29,30,31],.8,pan=-.2); s.pat('perc',q['cb'],'x...x...x...x...',[29,30,31],.45,pan=.2,g=.6)
    bach(s,BRK,28,.95); roll(s,BRK,28,1.3)
    pan_(s,[(None,.5),('E5',.5),('G5',.5),('B5',.5),(None,.5),('A5',.5),('G5',.5),('E5',.5)]*2+[(None,.5),('E5',.5),('G5',.5),('B5',.5),(None,.5),('D6',.5),('B5',.5),('A5',.5),('F#5',2),('A5',2)],28); fill(s,d,31,2); s.hit('fx',d['cs'],31*4,.9)
    # 32-39 all of them, at full height
    beachkit(s,d,q,range(32,40)); s.pat('snare',d['s'],'..x...x...x...x.',range(32,40),.7); s.pat('ride',d['r'],'X.x.X.x.X.x.X.x.',range(32,40),.6,pan=-.3); s.pat('claps',d['cl'],'....X.......X...',range(32,40),.8); bass(s,CB,32,'run'); skank(s,CB,32,1,(.5,1.5,2,2.5,3.5)); roll(s,CB,32,1); surf(s,SOAR,32,tr=-12); s.play('tpt','tpt',SOAR,start=128,v=.96,early=.01,pan=.2,rel=.08); s.play('tpt','tpt',SOARH,start=128,v=.88,early=.01,pan=-.2,rel=.08); pan_(s,SOAR,32,g=.9); brass(s,CB,32,[(0,),(0,3.5)],g=.7); fill(s,d,39,2); s.hit('crash',d['c'],36*4,.9)
    # the surf guitar's amplifier: hardly driven, a tremolo on its volume, a long spring behind it
    x=s.t['surf']; x=amp(comp(x,-34,3,25),1.1,[(60,-40),(200,-3),(500,0),(1800,3),(3500,5),(6000,-2),(9000,-22)],150); tt=np.arange(s.n)/SR; x*=(1-.16*(1+np.sin(2*np.pi*5*tt))/2)[:,None].astype(np.float32); s.t['surf']=(x*np.array([1,.55],np.float32)).astype(np.float32)
    m=dict(MIXR); m['surf']=(-.5,-5,[(120,-14),(400,0),(2500,2),(9000,-4)]); m['mar']=(-3.5,-14,[(150,-6),(1500,1),(4000,3)]); m['mel']=(1.5,-11,[(150,-6),(1200,1),(4000,4)]); m['pan']=(-4.5,-9,[(300,-10),(700,0),(4000,2)]); m['perc']=(3,-14,[(90,-6),(300,0),(4000,3)]); m['clean']=(-5,-9,m['clean'][2]); m['kick']=(-1,-30,m['kick'][2]); m['snare']=(-2.5,-13,m['snare'][2]); m['tpt']=(.5,-10,m['tpt'][2])
    return s,finish(s,-17,m,[(0,-.5),(4,-1),(12,-.5),(20,0),(28,.3),(32,.8)])
if __name__=='__main__': make({'fv2-race-beach':beach})
