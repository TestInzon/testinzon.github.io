# Race Day in the colours of a place: one version for each race map (the owner, 25 Dec 2026:
# "Yes each different race day"). The same tune, speed, chords and number of bars as Race Day
# itself, so the last stretch, the bar it waits for and the picks in Settings go on working;
# other players, another drum kit, another mood. The circuit is Race Day's own home and keeps
# the original (race-day.py). No credit needed: the recordings are the ones band.py names, all
# CC0; what no free recording gives (plucked silk strings, a banjo, reeds, a whistle, a steel
# pan, synthesizers) is drawn from numbers here.
#   beach     surf guitar with a spring reverb, marimba, steel pan, congas, trumpets
#   mountain  horns, a choir, galloping strings, harp, bells, kettledrums, trumpets at the top
#   outback   a low twanging guitar, a whistle, a mouth organ, stomps and claps, a rolling snare
#   harvest   a fiddle, a banjo, a squeezebox, clarinet and piccolo, plucked double bass
#   city      synthesizers: octave bass, neon arpeggios, a singing lead, a big snare
#   blossom   plucked silk strings, a breathy flute, hourglass drum rhythms, strings, wind chimes
#   BAND_SAMPLES=/a/folder python3 tools/race-day-maps.py [fv2-race-harvest ...]
#   each map: fv2-race-<map> (150 a minute, 40 bars) and fv2-last-<map> (168, 24 bars)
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
    return s,finish(springs(s),-17,BEACH,[(0,-.5),(4,-1),(12,-.5),(20,0),(28,.3),(32,.8)])
BEACH=dict(MIXR,surf=(-.5,-5,[(120,-14),(400,0),(2500,2),(9000,-4)]),mar=(-3.5,-14,[(150,-6),(1500,1),(4000,3)]),mel=(1.5,-11,[(150,-6),(1200,1),(4000,4)]),pan=(-4.5,-9,[(300,-10),(700,0),(4000,2)]),perc=(3,-14,[(90,-6),(300,0),(4000,3)]),
    clean=(-5,-9,MIXR['clean'][2]),kick=(-1,-30,MIXR['kick'][2]),snare=(-2.5,-13,MIXR['snare'][2]),tpt=(.5,-10,MIXR['tpt'][2]))
def springs(s):    # the surf guitar's amplifier: hardly driven, a tremolo on its volume, a long spring behind it
    x=s.t['surf']; x=amp(comp(x,-34,3,25),1.1,[(60,-40),(200,-3),(500,0),(1800,3),(3500,5),(6000,-2),(9000,-22)],150); x*=(1-.16*(1+np.sin(2*np.pi*round(5*s.n/SR)*np.arange(s.n)/s.n))/2)[:,None].astype(np.float32); s.t['surf']=(x*np.array([1,.55],np.float32)).astype(np.float32); return s
# ---------------------------------------------------------------- more players
def more(k,d,pat,keep=None):
    """a recorded instrument, its octave found by listening to it"""
    I=Inst(V+d,pat,up=0,keep=keep); off=[]
    for m,L in I.z.items(): off.append(pitch(load(next(iter(L.values()))[0],6),40,3200)-m)
    off=[a for a in off if a==a]; o=int(round(np.median(off)/12)*12); I.z={m+o:L for m,L in I.z.items()}; _I[k]=I
    for m,L in list(I.z.items()):
        for l in L.values():
            for f in l: e=pitch(load(f,6),40,3200)-m; TUNE[f]=e if abs(e)<.5 else 0
    return o
MORE=dict(fid=('Strings/Solo Violin/Arco Vib',r'LLVln_ArcoVib_'+NAME+r'_(?P<v>f|p)'),fids=('Strings/Solo Violin/spic',r'LLVln_spic_'+NAME+r'_v(?P<v>\d)_rr(?P<r>\d)'),
  vlp=('Strings/Violin Section/Pizz',r'VlnEns_Pizz_'+NAME+r'_v(?P<v>\d)'),vap=('Strings/Viola Section/pizz',r'ViolaEns_pizz_'+NAME+r'_v(?P<v>\d)'),cbp=('Strings/Solo Contrabass/Pizz',r'BKCtbss_Pizz_'+NAME+r'_v(?P<v>\d)'),
  cla=('Woodwinds/Clarinet/susLong',r'DCClar_susLong_'+NAME+r'_v(?P<v>\d)'),flu=('Woodwinds/Flute/susvib',r'LDFlute_susvib_'+NAME+r'_v(?P<v>\d)'),pic=('Woodwinds/Piccolo/Sus',r'piccolo_'+NAME+r'_sustain'))
def bring(*ks):
    for k in ks:
        if k not in _I: more(k,*MORE[k])
def hz(m): return 440*2**((m-69)/12)
def pluck(s,bus,seq,start,tr=0,g=1,pan=0,kind='silk',human=.004):
    """strings plucked by hand, partial by partial. silk: soft, a little bend and a shake on long notes. banjo: short, bright, a skin under it"""
    P=dict(silk=(.16,1.9,.010,1.15,1.7),banjo=(.09,5.2,.012,.8,.75))[kind]; t0=start*4
    for e in seq:
        p,d=e[0],e[1]; a=e[2] if len(e)>2 else 1
        if p is not None:
            m=(midi(p) if isinstance(p,str) else p)+tr; long=d*s.beat>.42; sec=min(P[4],d*s.beat+(.5 if kind=='silk' else .25)); n=int(sec*SR); t=np.arange(n)/SR
            c=np.zeros(n)
            if kind=='silk': c=-.55*np.exp(-t/.018)+(.32*np.clip((t-.14)/.12,0,1)*np.sin(2*np.pi*5.4*t)*np.exp(-np.maximum(t-.5,0)/.5) if long else 0)
            ph=2*np.pi*np.cumsum(hz(m)*2**(c/12))/SR; y=np.zeros(n)
            for h in range(1,int(min(11000/hz(m),34))+1): y+=np.sin(np.pi*h*P[0])/h**P[3]*np.exp(-t*P[1]*(1+P[2]*h*h))*np.sin(h*np.sqrt(1+.00012*h*h)*ph)
            k=min(n,int(.02*SR)); y[:k]+=s.r.normal(0,.35 if kind=='banjo' else .16,k)*np.exp(-t[:k]/.003)
            if kind=='banjo': y+=.5*np.sin(2*np.pi*290*t)*np.exp(-t/.03)
            r=int(.05*SR); y[-r:]*=np.linspace(1,0,r); y=y/(np.abs(y).max()+1e-9)*.35*a; s.put(bus,np.stack([y,y],1).astype(np.float32),t0,g,pan,0,human)
        t0+=d
def grace(seq,up=2):
    """a short note from below into the long ones, as on a silk-stringed zither"""
    o=[]
    for e in seq:
        p,d=e[0],e[1]
        if p is not None and d>=1.5: o+=[(midi(p)-up,.125,.55),(p,d-.125)]
        else: o.append((p,d))
    return o
def reed(s,bus,seq,start,tr=0,g=1,pan=0,kind='box',leg=.92):
    """reeds: box = a squeezebox, two banks a hair apart; harp = a mouth organ that leans into its notes"""
    t0=start*4
    for e in seq:
        ps,d=e[0],e[1]; a=e[2] if len(e)>2 else 1
        if ps is not None:
            n=int(d*leg*s.beat*SR)+int(.06*SR); t=np.arange(n)/SR; y=np.zeros((n,2)); ev=np.minimum(t/.028,1)*np.clip((n/SR-t)/.06,0,1); long=d*s.beat>.4
            for p in(ps if isinstance(ps,(list,tuple)) else [ps]):
                m=(midi(p) if isinstance(p,str) else p)+tr
                for q,dt in enumerate((-.055,.065) if kind=='box' else (-.02,.02)):
                    c=np.full(n,dt); 
                    if kind=='harp': c=c-.7*np.exp(-t/.05)+(.18*np.clip((t-.2)/.15,0,1)*np.sin(2*np.pi*5.8*t) if long else 0)
                    ph=2*np.pi*np.cumsum(hz(m)*2**(c/12))/SR
                    for h in range(1,int(min(8000/hz(m),24))+1):
                        f=h*hz(m); am=(1 if h%2 else .62)/h**.75/(1+(f/(2600 if kind=='box' else 3200))**4)*(1+(1.3*np.exp(-((f-1500)/500)**2) if kind=='harp' else 0)); y[:,q]+=am*np.sin(h*ph+h*q)
            y=y*(.8 if kind=='box' else 1); trem=1 if kind=='box' else (1-.22*np.clip((t-.15)/.2,0,1)*(1+np.sin(2*np.pi*5.8*t))/2); y=(y*(ev*trem)[:,None]*.05*a); y=.5*y+.5*y.mean(1,keepdims=True); s.put(bus,y.astype(np.float32),t0,g,pan,.012)
        t0+=d
def mono(s,bus,seq,start,tr=0,g=1,pan=0,kind='lead',glide=.03):
    """one voice that slides from note to note: a whistle, or a singing synthesizer"""
    t0=start*4*s.beat; T=sum(e[1] for e in seq)*s.beat; n=int((T+.3)*SR); t=np.arange(n)/SR; f=np.full(n,np.nan); a=np.zeros(n); v=np.zeros(n); x=0
    for e in seq:
        p,d=e[0],e[1]*s.beat; i,j=int(x*SR),int((x+d)*SR)
        if p is not None: f[i:j]=(midi(p) if isinstance(p,str) else p)+tr; a[i:min(n,int((x+d*.94)*SR))]=1; q=t[i:j]-x; v[i:j]=np.clip((q-.16)/.2,0,1)*(d>.4)
        x+=d
    ok=np.where(~np.isnan(f),np.arange(n),0); np.maximum.accumulate(ok,out=ok); f=f[ok]; f=np.where(np.isnan(f),f[~np.isnan(f)][0],f)
    def sm(z,sec): k=max(2,int(sec*SR)); c=np.cumsum(np.insert(np.concatenate([np.full(k,z[0]),z]),0,0.)); return (c[k+1:]-c[1:-k])[:n]/k
    w=dict(whistle=(5.6,.28),lead=(5.2,.22),square=(5.8,.16))[kind]; m=sm(f,glide)+w[1]*v*np.sin(2*np.pi*w[0]*t); a=sm(a,.022 if kind!='whistle' else .045); ph=2*np.pi*np.cumsum(hz(m))/SR; y=np.zeros((n,2)); top=hz(m.max())
    if kind=='whistle':
        b=s.r.normal(0,1,n); z=np.sin(ph)+.035*np.sin(2*ph); br=np.zeros(n); k=int(.0022*SR); br=np.convolve(b,np.sin(np.linspace(0,np.pi,k)),'same')/k**.5*np.sin(ph)*.10; y[:,0]=y[:,1]=(z+br)*a
    else:
        for q,dt in enumerate((-.07,.07)):
            for h in range(1,int(min(9000/top,40))+1):
                if kind=='square' and h%2==0: continue
                y[:,q]+=np.sin(h*ph*2**(dt/12)+h*q*.7)/h/(1+(h*top/(3400 if kind=='lead' else 2600))**2)
        y*=a[:,None]
    y=y/(np.abs(y).max()+1e-9)*.3; s.put(bus,y.astype(np.float32),start*4,g,pan,0,.0005)
def pad(s,bus,ch,st,g=1,base=60,cut=1500):
    for i,c in enumerate(ch):
        n=int(4*s.beat*SR)+int(.25*SR); t=np.arange(n)/SR; e=np.minimum(t/.09,1)*np.clip((n/SR-t)/.25,0,1); y=np.zeros((n,2))
        for m in tri(c,base)+[tri(c,base)[0]+12]:
            for q,dt in enumerate((-.09,.09)):
                for h in range(1,int(7000/hz(m))+1): y[:,q]+=np.sin(2*np.pi*hz(m)*2**(dt/12)*h*t+h*q+m)/h/(1+(h*hz(m)/cut)**2)
        s.put(bus,(y*e[:,None]*.05).astype(np.float32),(st+i)*4,g)
def sbass(s,ch,st,g=1):
    """a synthesizer bass jumping its octave in eighths"""
    for i,c in enumerate(ch):
        r=R[c]-12; r=r if r>=28 else r+12
        for e in range(8):
            m=r+(12 if e%2 else 0); n=int(.5*s.beat*SR*.92); t=np.arange(n)/SR; y=np.zeros(n)
            for h in range(1,int(5000/hz(m))+1): y+=np.sin(2*np.pi*hz(m)*h*t)/h/(1+(h*hz(m)/(350+1900*np.exp(-t/.06)))**2)
            y*=np.minimum(t/.003,1)*np.clip((n/SR-t)/.015,0,1)*np.exp(-t*1.5); s.put('bass',np.stack([y,y],1).astype(np.float32)*.2,(st+i)*4+e*.5,g*(1 if e%2==0 else .8),0,0,.0005)
def horns(s,seq,start,tr=-12,v=.9,g=1): s.play('hrn','hn',seq,start=start*4,tr=tr,v=v,leg=1.03,rel=.16,early=.03,pan=-.2,g=g); 
def choirs(s,ch,st,g=1,up=0):
    last=None
    for i,c in enumerate(ch):
        cls=[(R[c]+k)%12 for k in(0,3 if c in MIN else 4,7)]; best=None
        for inv in range(3):
            v=[]; f=59+up
            for k in range(3): q=cls[(inv+k)%3]; m=f+((q-f)%12); v.append(m); f=m+1
            cost=sum(abs(x-y) for x,y in zip(v,last)) if last else abs(v[0]-60-up)
            if best is None or cost<best[0]: best=(cost,v)
        last=best[1]
        for j,m in enumerate(last+[last[0]-12]): x=aah(m,4*s.beat+.4).copy(); k=int(.4*SR); x[-k:]*=np.linspace(1,0,k)[:,None]; s.put('choir',x,(st+i)*4,g,(-.35,0,.35,.1)[j],.09,.01)
def sing(s,seq,start,tr=0,g=1):
    """the choir takes the tune"""
    t=start*4
    for p,d,*_ in seq:
        if p is not None: x=aah(midi(p)+tr,round(d*s.beat+.22,2)).copy(); k=int(.2*SR); x[-k:]*=np.linspace(1,0,k)[:,None]; s.put('sing',x,t,g,0,.07,.005)
        t+=d
def gallop(s,ch,st,g=1,hi=True):
    """strings at a gallop: long, short, short"""
    for i,c in enumerate(ch):
        r=R[c]; t=tri(c,64)
        for b in range(4):
            for o,l,a in((0,.5,1),(.5,.25,.7),(.75,.25,.8)):
                s.play('spic','vcs',[(r+(12 if r<43 else 0),l,a)],start=(st+i)*4+b+o,v=.85,leg=.9,rel=.08,pan=.35,g=g)
                if hi: s.play('spic','vlns',[(t[(b+(o>0))%3],l,a)],start=(st+i)*4+b+o,v=.8,leg=.9,rel=.08,pan=-.35,g=g*.9)
def strings(s,ch,st,g=1,v=.65):
    for i,c in enumerate(ch):
        t=tri(c,60); b=(st+i)*4; s.play('str','vla',[(t[:2],4)],start=b,v=v,leg=1.02,rel=.35,early=.06,pan=.2,att=.05,g=g); s.play('str','vc',[(R[c]+(0 if R[c]>40 else 12),4)],start=b,v=v,leg=1.02,rel=.3,early=.06,pan=.35,att=.05,g=g); s.play('str','vln',[([t[1]+12,t[2]+12],4)],start=b,v=v,leg=1.02,rel=.35,early=.06,pan=-.3,att=.05,g=g*.8)
def hrp(s,ch,st,g=1):
    for i,c in enumerate(ch):
        t=tri(c,60); L=[t[0],t[2],t[1]+12,t[2],t[0]+12,t[2],t[1]+12,t[2]+12]
        for e,m in enumerate(L): s.play('harp','harp',[(m,.5)],start=(st+i)*4+e*.5,v=.75,leg=2.4,rel=.3,pan=-.3,g=g*(1 if e%4==0 else .8))
CHIMES=lambda:Hits(G(I+'Mark Trees/Legacy/*.wav'),layer='zzz',sec=5)
def oom(s,ch,st,bus='clean',k='gtc',g=1,ts=(1,3),base=62):
    for i,c in enumerate(ch):
        for t in ts: s.play(bus,k,[(tri(c,base),.4)],start=(st+i)*4+t,v=.8,leg=.7,rel=.04,pan=.35,g=g,human=.005)
def upright(s,ch,st,walk=False,v=.9,g=1):
    for i,c in enumerate(ch):
        r=R[c]-12; r=r if r>=28 else r+12
        for t,m,l in(((0,0,1),(1,7,1),(2,12,1),(3,7,1)) if walk else ((0,0,1.6),(2,7 if r+7<47 else -5,1.6),(3.5,0,.5))): s.play('bass','cbp',[(r+m,l)],start=(st+i)*4+t,v=v,leg=1,rel=.08,g=g)
# ---------------------------------------------------------------- the maps
def drums(): return dict(dr(),bd=BD(),sn=SN2(),tr=TRI(),sh=TSH(),sc=SOLOCLAP(),mt=CHIMES(),c1=perc('Conga-HitN*'),qn=perc('Quinto-HitN*'),lh=perc('LogDrumHi*'),ll=perc('LogDrumLo*'),cl2=perc('Claves1*'),gu=Hits(G(P_+'Guiro-*Hit*'),layer='zzz'),cb=perc('Cowbell1*'))
def top(s,d,b,full=True):
    s.hit('crash',d['c'],b*4,.92,pan=-.3)
    if full: s.hit('fx',d['cs'],b*4-1.6,.75)
def mountain(s,d,part,b,hot=0):
    ch=CB if part in('B','lift') else CA; bars=range(b,b+8)
    def ket(pat,g=1):
        for i,c in enumerate(ch):
            r=R[c]; r=r if 41<=r<=53 else r+12 if r<41 else r-12
            for t,v in pat: timp(s,'timp',r,(b+i)*4+t,v,g)
    if part=='intro':
        for i,c in enumerate(['E','C','D','D']):
            s.play('bell','tub',[(tri(c,64)[0],4)],start=(b+i)*4,v=.8,leg=1.5,rel=.5,pan=.3); 
            for t in(0,1.5,3): timp(s,'timp',{'E':40,'C':48,'D':50}[c],(b+i)*4+t,.8)
        choirs(s,['E','C','D','D'],b,1); gallop(s,['E','C','D','D'],b,1); horns(s,[('E5',3),('B4',1),('G5',3),('E5',1),('A5',3),('D5',1),('F#5',4)],b,v=.8); fill(s,d,b+3,2); return top(s,d,b,False)
    if part=='brk':
        hrp(s,['E','G','E','D'],b,1.2); s.play('flute','flu',[('E5',1.5),('G5',1.5),('A5',1),('B5',4),('E6',1.5),('D6',.5),('B5',2),('A5',4)],start=b*4,v=.8,leg=1.02,rel=.15,early=.03,pan=.1); choirs(s,['E','G','E','D'],b,.7)
        s.pat('big',d['bd'],'X.....x.X.......',[b,b+1,b+2],.8); s.pat('claps',d['cl'],'....X.......X...',[b,b+1,b+2,b+3],.6); s.play('spic','vcs',[(x,.5) for c in('E','G','E','D') for x in[R[c]+(12 if R[c]<43 else 0)]*8],start=b*4,v=.6,leg=.8,rel=.08,pan=.3); fill(s,d,b+3,2); return top(s,d,b)
    top(s,d,b,part!='A'); s.pat('big',d['bd'],'X.....x...x.....',bars,.85); gallop(s,ch,b); bass(s,ch,b,'eights')
    if part=='A': kit(s,d,bars,'drive',False); horns(s,HOOK,b); ket(((0,.8),(3,.6))); s.play('bell','glock',HOOK,start=b*4,v=.5,leg=1.5,rel=.3,pan=.3)
    if part=='A2': kit(s,d,bars,'double' if hot else 'drive',False); s.play('vlead','vln',HOOK,start=b*4,v=.95,leg=1.03,rel=.18,early=.05,pan=-.15); horns(s,HOOK,b,v=.95,g=.9); choirs(s,ch,b,1); hrp(s,ch,b); brass(s,ch,b,[(1.5,),(2.5,3)],g=.9); ket(((0,.85),(1.5,.6),(3,.7)))
    if part=='B': kit(s,d,bars,'double' if hot else 'chorus',False); sing(s,SOAR,b); s.play('vlead','vln',SOAR,start=b*4,v=.95,leg=1.03,rel=.18,early=.05,pan=-.15); horns(s,SOARH,b,v=.9,g=.7); hrp(s,ch,b); ket(((0,.9),(3,.7))); [s.play('bell','tub',[(tri(c,64)[0],4)],start=(b+i)*4,v=.8,leg=1.4,rel=.4,pan=.3) for i,c in enumerate(ch)]
    if part=='lift': kit(s,d,bars,'double',False); s.play('tpt','tpt',SOAR,start=b*4,v=.97,early=.01,pan=.2,rel=.08); s.play('tpt','tpt',SOARH,start=b*4,v=.88,early=.01,pan=-.2,rel=.08); sing(s,SOAR,b); s.play('vlead','vln',SOAR,start=b*4,v=.97,leg=1.03,rel=.18,early=.05); choirs(s,ch,b,1); brass(s,ch,b,[(0,),(0,3.5)],g=.8); horns(s,SOARH,b,v=.97,g=.7); ket(((0,.95),(1.5,.7),(2,.7),(3,.85))); [s.play('bell','tub',[(tri(c,64)[0],4)],start=(b+i)*4,v=.9,leg=1.4,rel=.4,pan=.3) for i,c in enumerate(ch)]
    fill(s,d,b+7,2 if part in('A2','lift') else 0)
MOUNTAIN=dict(snare=(-2.5,-14,MIXR['snare'][2]),tpt=(1.5,-10,MIXR['tpt'][2]),hrn=(0,-9,[(80,-8),(300,1),(1800,3),(7000,-4)]),vlead=(2,-9,[(180,-14),(800,0),(3000,2),(9000,-3)]),sing=(.5,-8,[(200,-10),(900,1),(3000,2)]),choir=(-5,-8,[(150,-8),(900,0),(3000,1)]),spic=(-4,-13,[(70,-4),(1200,2),(5000,3)]),harp=(-6.5,-10,[(150,-6),(3000,3)]),bell=(-7,-8,[(200,-12),(3000,1)]),flute=(1.5,-7,[(300,-14),(1500,1)]),timp=(-4,-11,[(60,2),(800,-2)]),big=(-3,-14,[(45,0),(80,3),(300,-4),(3000,3)]))
def outback(s,d,part,b,hot=0):
    ch=CB if part in('B','lift') else CA; bars=list(range(b,b+8))
    def tw(seq,at,tr=-12,g=1): s.play('twang','gtc',seq,start=at*4,tr=tr,v=.95,leg=1.03,rel=.07,vib=1,g=g)
    def boots(B,v=.9): s.pat('big',d['bd'],'X.......X.x.....',B,v); s.pat('claps',d['cl'],'....X.......X...',B,.85); s.pat('claps',d['sc'],'....x.......x.x.',B,.5,pan=.3)
    def road(B,full=1):
        s.pat('snare',d['s2'],'xoXoxoXoxoXoxoXx',B,.5 if full else .38); s.pat('kick',d['k'],'X...X...X...X.x.',B,.85); s.pat('hat',d['ta'],'..x...x...x...x.',B,.55,pan=-.4)
        if full: s.pat('snare',d['s'],'....X.......X...',B,.9)
    def riff(C,at): 
        for i,c in enumerate(C): r=R[c]; tw([(r,.5),(r,.25,.7),(r+3 if c in MIN else r+4,.25,.8),(r+7,.5),(r+5,.5),(r+7,.5),(r+12,.5),(r+7,.5),(r+5,.5)],at+i,0)
    if part=='intro': boots(range(b,b+4)); riff(['E','E','G','D'],b); mono(s,'whis',[(None,8),('B5',1.5),('A5',.5),('G5',1),('E5',1),('A5',4)],b,kind='whistle'); road([b+2,b+3],0); fill(s,d,b+3,2); return top(s,d,b,False)
    if part=='brk': boots(range(b,b+4)); mono(s,'whis',[('E5',1.5),('G5',1.5),('A5',1),('B5',1.5),('A5',.5),('G5',2),('E5',1.5),('G5',1.5),('B5',1),('A5',4)],b,kind='whistle'); riff(['E','G','E','D'],b); s.pat('perc',d['gu'],'x.x.x.x.x.x.x.x.',range(b,b+4),.4,pan=.3); fill(s,d,b+3,2); return top(s,d,b)
    top(s,d,b,part!='A'); bass(s,ch,b,'run' if hot or part=='lift' else 'eights'); 
    if part=='A': road(bars); tw(HOOK,b); skank(s,ch,b,.9); 
    if part=='A2': road(bars); boots(bars,.8); tw(HOOK,b,g=.9); mono(s,'whis',HOOK,b,kind='whistle'); skank(s,ch,b,1); [reed(s,'mouth',[(tri(c,67)[1:],.5),(None,1),(tri(c,67)[1:],.5),(None,1),(tri(c,67)[1:],1)],b+i,kind='harp',pan=.3) for i,c in enumerate(ch)]; chug(s,ch,b,'drive',.8)
    if part=='B': kit(s,d,bars,'chorus',False); boots(bars,.8); reed(s,'mouthl',SOAR,b,kind='harp',pan=.05); tw(SOARH,b,-12,.6); chug(s,ch,b,'open'); skank(s,ch,b,.8,(.5,1.5,2,2.5,3.5))
    if part=='lift': kit(s,d,bars,'double',False); s.pat('snare',d['s2'],'xoXoxoXoxoXoxoXx',bars,.42); boots(bars); lead(s,SOAR,b); reed(s,'mouthl',SOAR,b,kind='harp',pan=.15); mono(s,'whis',SOAR,b,kind='whistle',g=.8); tw(SOARH,b,-12,.6); chug(s,ch,b,'gallop'); skank(s,ch,b,1,(.5,1.5,2,2.5,3.5))
    if hot and part!='lift': s.pat('hat',d['h'],'xoxoxoxoxoxoxoxo',bars,.6,pan=.3); s.pat('kick',d['k'],'..x...x...x...x.',bars,.6)
    fill(s,d,b+7,1 if part=='A2' else 0 if part!='lift' else 2)
OUTBACK=dict(twang=(-1.5,-7,[(70,-8),(200,1),(1500,2),(4000,4),(9000,-3)]),whis=(-2,-7,[(300,-20),(1500,0),(4000,0)]),mouth=(-6,-11,[(250,-10),(1500,1),(6000,-3)]),mouthl=(0,-10,[(250,-8),(1500,1),(6000,-3)]),big=(-1,-15,[(45,0),(80,3),(300,-4),(3000,3)]),perc=(-8,-14,[(300,-6),(4000,2)]),gl=(-5,-20,None),gr=(-5,-20,None),lead=(-2.5,-11,None))
def harvest(s,d,part,b,hot=0):
    ch=CB if part in('B','lift') else CA; bars=list(range(b,b+8))
    def fid(seq,at,tr=0,g=1.9): s.play('fid','fid',seq,start=at*4,tr=tr,v=.95,leg=1.02,rel=.09,early=.03,g=g,pan=-.08)
    def reel(seq,at):   # short bows: the bite of the bow on top of the note
        q=bow(seq); fid(q,at,g=1.7); s.play('fid','fids',q,start=at*4,v=.95,leg=1,rel=.1,g=1.5,pan=-.08)
    def bow(seq):      # the long notes shaken into a dance: long, short, short
        o=[]
        for e in seq:
            p,q=e[0],e[1]
            if p is None or q<1: o.append((p,q)); continue
            k=int(q//1); o+=[(p,.5),(p,.25,.8),(p,.25,.85)]*k+([(p,q-k)] if q-k>0 else [])
        return o
    def barn(B,full=1):
        s.pat('snare',d['s2'],'xoXoxoXoxoXoxoXo',B,.45); s.pat('kick',d['k'],'X...X...X...X...',B,.8); s.pat('claps',d['cl'],'....X.......X...',B,.85); s.pat('perc',d['gu'],'..x...x...x...x.',B,.5,pan=.3); s.pat('hat',d['ta'],'..x.x.x...x.x.x.',B,.5,pan=-.4)
        if full: s.pat('snare',d['s'],'....x.......x...',B,.7)
    def ban(C,at,g=1):
        for i,c in enumerate(C):
            t=tri(c,62); L=[t[0],t[2],t[0]+12,t[1],t[2],t[0]+12,t[1],t[2]]*2; pluck(s,'banjo',[(m,.25,1 if k%8 in(0,3,6) else .7) for k,m in enumerate(L)],at+i,g=g,pan=.38,kind='banjo')
    def box(C,at,g=1): 
        for i,c in enumerate(C): reed(s,'box',[(None,.5),(tri(c,60),.5),(None,.5),(tri(c,60),.5)]*2,at+i,g=g,pan=-.35)
    if part=='intro': reel([('E5',2),('D5',1),('B4',1),('G4',2),('A4',1),('B4',1),('E5',2),('G5',2),('A5',2),('F#5',2)],b); ban(['E','G'],b+2); upright(s,['E','D'],b+2); s.pat('claps',d['cl'],'....X.......X...',range(b,b+4),.8); s.pat('big',d['bd'],'X.......X.......',range(b,b+4),.8); s.pat('snare',d['s2'],'xoXoxoXoxoXoxoXo',[b+2,b+3],.4); return top(s,d,b,False)
    if part=='brk': C=['E','G','E','D']; ban(C,b,1.2); s.play('wind','cla',[('E5',.5),('G5',.5),('B5',1),('A5',.5),('G5',.5),('E5',1),('D5',.5),('G5',.5),('B5',1),('A5',1),('G5',1),('E5',.5),('G5',.5),('B5',1),('D6',.5),('B5',.5),('G5',1),('A5',3),(None,1)],start=b*4,v=.9,leg=.95,rel=.06,early=.02,pan=.12); upright(s,C,b,True); s.pat('big',d['bd'],'X...X...X...X...',range(b,b+4),.7); s.pat('claps',d['cl'],'....X.......X.X.',range(b,b+4),.95); s.pat('claps',d['sc'],'..x...x...x...x.',range(b,b+4),.5,pan=-.3); fill(s,d,b+3,1); return top(s,d,b)
    top(s,d,b,part!='A')
    if part=='A': barn(bars,hot); upright(s,ch,b,bool(hot)); fid(HOOK,b); ban(ch,b,.8); box(ch,b,.8)
    if part=='A2': barn(bars); upright(s,ch,b,True); reel(HOOK,b); s.play('wind','cla',HOOK,start=b*4,g=.8,v=.9,leg=1,rel=.08,early=.02,pan=.15); ban(ch,b); box(ch,b); s.play('pizz','vlp',[(tri(c,64)[k%3]+(12 if k%4==3 else 0),.5) for c in ch for k in range(8)],start=b*4,v=.8,leg=.9,rel=.08,pan=-.3)
    if part=='B': barn(bars); s.pat('ride',d['r'],'X.x.X.x.X.x.X.x.',bars,.5,pan=-.3); upright(s,ch,b,bool(hot)); reed(s,'boxl',SOAR,b,pan=.05); reed(s,'boxl',SOARH,b,g=.6,pan=.05); fid(SOAR,b); ban(ch,b); strings(s,ch,b,1)
    if part=='lift': barn(bars); kit(s,d,bars,'double',False); upright(s,ch,b,True); fid(SOAR,b); fid(SOARH,b,g=1.2); reed(s,'boxl',SOAR,b,pan=.1); s.play('pico','pic',SOAR,start=b*4,v=.8,leg=1,rel=.08,early=.02,pan=.2); s.play('wind','cla',SOARH,start=b*4,v=.9,leg=1,rel=.08,early=.02,pan=.15); ban(ch,b,1.1); strings(s,ch,b,1); brass(s,ch,b,[(0,),(0,3.5)],v=.8,g=.7)
    if hot and part!='lift': s.pat('kick',d['k'],'..x...x...x...x.',bars,.6); s.pat('hat',d['h'],'xoxoxoxoxoxoxoxo',bars,.55,pan=.3)
    fill(s,d,b+7,1 if part!='lift' else 2)
HARVEST=dict(fid=(2,-10,[(150,-14),(500,0),(2500,1),(5000,0),(10000,-4)]),banjo=(-4.5,-16,[(150,-10),(800,0),(3000,2),(8000,-2)]),box=(-7,-15,[(200,-8),(1500,1),(6000,-5)]),boxl=(-1.5,-12,[(200,-8),(1500,1),(6000,-5)]),wind=(-1.5,-11,[(150,-10),(1500,1)]),pizz=(-6,-13,[(150,-6),(3000,2)]),pico=(-7,-11,[(400,-12),(3000,-2)]),str=(-7,-11,[(150,-6),(3000,1)]),big=(-3,-15,[(45,0),(80,3),(300,-4),(3000,3)]),perc=(-9,-16,[(300,-6),(4000,1)]),bass=(1,-24,[(35,-6),(60,1),(130,2),(400,-1),(1500,3),(6000,-8)]))
def city(s,d,part,b,hot=0):
    ch=CB if part in('B','lift') else CA; bars=list(range(b,b+8))
    def beat(B,full=1):
        s.pat('kick',d['k'],'X...X...X...X...' if full else 'X.....x.X.......',B,.92); s.pat('hat',d['h'],'..X...X...X...X.',B,.75,pan=.25); s.pat('hat',d['h'],'xo.oxo.oxo.oxo.o',B,.45,pan=-.3)
        if full: s.pat('gate',d['s'],'....X.......X...',B,.95); s.pat('claps',d['cl'],'....X.......X...',B,.9)
    def neon(C,at,g=1,base=72): 
        for i,c in enumerate(C): t=tri(c,base); L=[t[0],t[1],t[2],t[0]+12,t[1]+12,t[0]+12,t[2],t[1]]*2; synth(s,'syn',L,(at+i)*4,g=g,pan=.55,dec=.14,cut=(400,4200))
    if part=='intro': C=['E','C','G','D']; pad(s,'pad',C,b); neon(C,b); beat([b+2],0); s.pat('kick',d['k'],'X...X...X...X...',[b,b+1],.85); sbass(s,['G','D'],b+2); s.pat('gate',d['s'],'x.x.x.x.xxxxXXXX',[b+3],.7); mono(s,'lead2',[(None,8),('B5',1.5),('A5',.5),('G5',1),('E5',1),('A5',4)],b); return top(s,d,b,False)
    if part=='brk': C=['E','G','E','D']; pad(s,'pad',C,b,1.2); neon(C,b,1.2,60); s.pat('claps',d['cl'],'....X.......X...',range(b,b+4),.9); s.pat('hat',d['h'],'xoxoxoxoxoxoxoxo',range(b,b+4),.6,pan=.25); mono(s,'lead2',[(None,.5),('E5',.5),('G5',.5),('B5',.5),(None,.5),('A5',.5),('G5',.5),('E5',.5)]*2+[(None,.5),('E5',.5),('G5',.5),('B5',.5),(None,.5),('D6',.5),('B5',.5),('A5',.5),('F#5',2),('A5',2)],b,kind='square'); s.pat('gate',d['s'],'x.x.x.x.xxxxXXXX',[b+3],.8); sbass(s,['E','G'],b+1); return top(s,d,b)
    top(s,d,b,part!='A'); sbass(s,ch,b); beat(bars); pad(s,'pad',ch,b,.8)
    if part=='A': mono(s,'lead2',HOOK,b); neon(ch,b,.9)
    if part=='A2': mono(s,'lead2',HOOK,b); mono(s,'sq',HOOK,b,tr=12,kind='square',g=.8,pan=.2); neon(ch,b); chug(s,ch,b,'drive',.8); s.pat('hat',d['o'],'..x...x...x...x.',bars,.6,pan=.3,cut=.2)
    if part=='B': mono(s,'lead2',SOAR,b); mono(s,'sq',SOARH,b,kind='square',pan=-.2); neon(ch,b,1.1,84); s.pat('hat',d['o'],'..X...X...X...X.',bars,.7,pan=.3,cut=.25); s.pat('ride',d['r'],'x.x.x.x.x.x.x.x.',bars,.45,pan=-.3); chug(s,ch,b,'open',.8)
    if part=='lift': mono(s,'lead2',SOAR,b); lead(s,SOAR,b); mono(s,'sq',SOARH,b,kind='square',pan=-.2); neon(ch,b,1.1,84); chug(s,ch,b,'gallop'); s.pat('hat',d['o'],'..X...X...X...X.',bars,.75,pan=.3,cut=.25); s.pat('snare',d['s2'],'xoxoxoxoxoxoxoxo',bars,.3); brass(s,ch,b,[(0,1.5),(0,1.5,3)],g=.7); choirs(s,ch,b,.7)
    if hot and part!='lift': s.pat('snare',d['s2'],'xoxoxoxoxoxoxoxo',bars,.3)
    s.pat('gate',d['s'],'........x.x.xxxX',[b+7],.8); s.pat('toms',d['t1'],'........X.......',[b+7],.8,pan=-.3); s.pat('toms',d['t2'],'..........X.....',[b+7],.8); s.pat('toms',d['t3'],'............X.X.',[b+7],.85,pan=.3)
CITY=dict(lead2=(2,-10,[(150,-14),(500,0),(2500,1),(9000,-3)]),sq=(-4,-9,[(300,-10),(2000,0),(9000,-6)]),pad=(-6,-9,[(150,-14),(600,0),(3000,0),(9000,-6)]),syn=(-4,-13,[(200,-30),(500,-3),(3000,1),(9000,-3)]),gate=(-1.5,-6,[(100,-10),(200,3),(900,-1),(4000,2),(12000,0)]),bass=(1,-40,[(35,-6),(60,1),(120,2),(300,0),(900,2),(5000,-6)]),gl=(-5,-20,None),gr=(-5,-20,None),lead=(-1.5,-11,None),choir=(-8,-8,[(150,-8),(3000,1)]))
def blossom(s,d,part,b,hot=0):
    ch=CB if part in('B','lift') else CA; bars=list(range(b,b+8))
    def silk(seq,at,tr=0,g=1,gr=True): pluck(s,'silk',grace(seq) if gr else seq,at,tr,g,-.1)
    def flute(seq,at,g=1):
        s.play('flute','flu',seq,start=at*4,v=.9,leg=1.03,rel=.14,early=.03,vib=1,pan=.12,g=g); t=at*4   # and the breath in it
        for p,q,*_ in seq:
            if p is not None:
                n=int(q*s.beat*SR); X=np.fft.rfft(s.r.normal(0,1,n)); f=np.fft.rfftfreq(n,1/SR); h=hz(midi(p)); X*=np.exp(-((f-h)/(h*.12))**2)+.5*np.exp(-((f-3*h)/(h*.5))**2); y=np.fft.irfft(X,n); x=np.arange(n)/SR; y=y/(y.std()+1e-9)*.012*(np.exp(-x/.06)*1.6+.5)*np.minimum(x/.01,1)*np.clip((n/SR-x)/.05,0,1); s.put('flute',np.stack([y,y],1).astype(np.float32),t,g,.12)
            t+=q
    def hour(B,full=1):     # an hourglass drum: low hand on the left, stick on the right
        s.pat('low',d['bd'],'X.....x.X...x...',B,.85,pan=-.15); s.pat('stick',d['lh'],'x..x..x...x.x.xx',B,.8,pan=.3); s.pat('stick',d['c1'],'..x.....x.....x.',B,.6,pan=.15); s.pat('hat',d['ta'],'x...x...x...x...',B,.4,pan=-.4)
        if full: s.pat('kick',d['k'],'X...X...X...X.x.',B,.82); s.pat('snare',d['s'],'....X.......X...',B,.75); s.pat('hat',d['h'],'xoXoxoXoxoXoxoXo',B,.55,pan=.3)
    def rain(C,at,g=1):
        for i,c in enumerate(C): t=tri(c,64); L=[t[0]+12,t[2],t[1],t[2],t[0]+12,t[1]+12,t[0]+12,t[2]]*2; pluck(s,'silk2',[(m,.25,1 if k%4==0 else .7) for k,m in enumerate(L)],at+i,g=g,pan=.4)
    def pz(C,at,g=1): s.play('pizz','vlp',[(tri(c,64)[k%3]+(12 if k%4==3 else 0),.5) for c in C for k in range(8)],start=at*4,v=.8,leg=.9,rel=.08,pan=-.35,g=g); s.play('pizz','vap',[(tri(c,60)[0],1) for c in C for k in range(4)],start=at*4,v=.8,leg=.9,rel=.08,pan=.2,g=g)
    if part=='intro': s.hit('chime',d['mt'],b*4,.9,pan=.2); pluck(s,'silk',[('E4',.25),('G4',.25),('A4',.25),('B4',.25),('D5',.25),('E5',.25),('G5',.25),('A5',.25),('B5',2),('A5',.5),('G5',.5),('E5',2),('D5',1),('B4',1),('E5',1.5),('G5',.5),('A5',2)],b); hour([b+1,b+2,b+3],0); strings(s,['E','C','G','D'],b,.9,.5); fill(s,d,b+3,0); s.hit('low',d['bd'],b*4,.99,g=1.3); s.hit('kick',d['k'],b*4,.95); return top(s,d,b,False)
    if part=='brk': C=['E','G','E','D']; s.hit('chime',d['mt'],b*4,.9,pan=.2); rain(C,b,1.2); flute([('B5',1.5),('A5',.5),('G5',1),('E5',1),('D5',1.5),('E5',.5),('G5',2),('A5',1.5),('B5',.5),('D6',1),('B5',1),('A5',4)],b); hour(range(b,b+4),0); s.pat('claps',d['cl'],'....X.......X.x.',range(b,b+4),.7); fill(s,d,b+3,2); return top(s,d,b)
    top(s,d,b,part!='A'); s.hit('chime',d['mt'],b*4,.8,pan=.2); bass(s,ch,b,'run' if hot or part=='lift' else 'eights'); hour(bars)
    if part=='A': silk(HOOK,b); pz(ch,b); 
    if part=='A2': flute(HOOK,b); silk(HOOK,b,g=.9); rain(ch,b); strings(s,ch,b,1); pz(ch,b,.8)
    if part=='B': kit(s,d,bars,'chorus',False); s.play('vlead','vln',SOAR,start=b*4,v=.95,leg=1.03,rel=.18,early=.05,pan=-.1); flute(SOARH,b); silk(SOAR,b,g=.9,gr=False); rain(ch,b,.9); hrp(s,ch,b); strings(s,ch,b,.8)
    if part=='lift': kit(s,d,bars,'double',False); s.play('vlead','vln',SOAR,start=b*4,v=.97,leg=1.03,rel=.18,early=.05,pan=-.1); flute(SOAR,b); pluck(s,'silk',pick(SOAR),b,g=.42,pan=-.1); s.play('tpt','tpt',SOARH,start=b*4,v=.8,early=.01,pan=.2,rel=.08); rain(ch,b); hrp(s,ch,b); strings(s,ch,b,1); brass(s,ch,b,[(0,),(0,3.5)],v=.8,g=.7)
    if hot and part!='lift': s.pat('kick',d['k'],'..x...x...x...x.',bars,.6); s.pat('claps',d['cl'],'....X.......X...',bars,.7)
    fill(s,d,b+7,0 if part!='lift' else 2)
BLOSSOM=dict(silk=(-.8,-10,[(120,-10),(400,0),(2000,2),(5000,2),(10000,-3)]),silk2=(-6,-11,[(200,-8),(2500,2),(8000,-2)]),flute=(2,-7,[(250,-14),(1200,1),(6000,0)]),pizz=(-5,-12,[(120,-6),(3000,2)]),vlead=(2,-9,[(180,-14),(800,0),(3000,2),(9000,-3)]),str=(-6.5,-10,[(150,-6),(3000,1)]),harp=(-8,-10,[(150,-6),(3000,3)]),low=(-2,-13,[(45,0),(80,3),(300,-2),(3000,3)]),stick=(-3.5,-13,[(120,-6),(800,1),(4000,3)]),chime=(-9,-8,[(1000,-10),(5000,0)]),tpt=(-4,-10,[(200,-12),(1500,1),(3000,1)]))
def beachlast():
    s=Song(168,24,16); d=dr(); q=dict(c=perc('Conga-HitN*'),qn=perc('Quinto-HitN*'),cl=perc('Claves1*'))
    for b,ch,part in((0,CB,'B'),(8,CA,'A'),(16,CB,'lift')):
        B=range(b,b+8); beachkit(s,d,q,B); s.pat('snare',d['s'],'..x...x...x...x.',B,.62); s.pat('ride',d['r'],'X.x.X.x.X.x.X.x.',B,.55,pan=-.3); s.pat('claps',d['cl'],'....X.......X...',B,.8); bass(s,ch,b,'run'); skank(s,ch,b,1,(.5,1.5,2,2.5,3.5)); roll(s,ch,b,1)
        if part=='B': surf(s,SOAR,b,tr=-12); s.play('tpt','tpt',SOARH,start=b*4,v=.92,early=.01,pan=.2,rel=.08); pan_(s,SOAR,b,g=.9); fill(s,d,b+7,2)
        if part=='A': s.play('mel','mar',HOOK,start=b*4,v=.97,leg=1.3,rel=.2); surf(s,HOOK,b,tr=-12); pan_(s,HOOK,b,g=.9); brass(s,ch,b,[(1.5,3),(2.5,3,3.5)],g=.8); fill(s,d,b+7,0); s.hit('fx',d['cs'],(b+7)*4,.9)
        if part=='lift': surf(s,SOAR,b,tr=-12); s.play('tpt','tpt',SOAR,start=b*4,v=.98,early=.01,pan=.2,rel=.08); s.play('tpt','tpt',SOARH,start=b*4,v=.9,early=.01,pan=-.2,rel=.08); pan_(s,SOAR,b,g=.9); brass(s,ch,b,[(0,1.5),(0,1.5,3)],g=.7); fill(s,d,b+7,2)
    return s,finish(springs(s),-16.5,BEACH,[(0,0),(8,-.6),(16,.8)])
def play(fn,need,extra,seed,pre=None):
    m=dict(MIXR); m['kick']=(-1,-30,MIXR['kick'][2]); m.update(extra)
    def race_():
        bring(*need); s=Song(150,40,seed); d=drums()
        for part,b in(('intro',0),('A',4),('A2',12),('B',20),('brk',28),('lift',32)): fn(s,d,part,b)
        return s,finish(pre(s) if pre else s,-17,m,[(0,-.5),(4,-1.2),(12,-.6),(20,0),(28,.3),(32,.9)])
    def last_():
        bring(*need); s=Song(168,24,seed+1); d=drums()
        for part,b in(('B',0),('A2',8),('lift',16)): fn(s,d,part,b,1)
        return s,finish(pre(s) if pre else s,-16.5,m,[(0,0),(8,-.6),(16,.8)])
    return race_,last_
def wobble(s):      # the low guitar's amplifier: a tremolo and a little dirt
    x=s.t['twang']; x=amp(comp(x,-34,3,25),1.6,[(60,-40),(160,0),(500,0),(1800,3),(3500,5),(6000,-2),(9000,-22)],110); s.t['twang']=(x*(1-.22*(1+np.sin(2*np.pi*round(5.2*s.n/SR)*np.arange(s.n)/s.n))/2)[:,None]).astype(np.float32); return s
PARTS={'fv2-race-beach':beach,'fv2-last-beach':beachlast}
for name,(fn,need,mix,seed,pre) in dict(mountain=(mountain,('flu',),MOUNTAIN,21,None),outback=(outback,(),OUTBACK,31,wobble),harvest=(harvest,('fid','fids','vlp','cla','pic','cbp'),HARVEST,41,None),city=(city,(),CITY,51,None),blossom=(blossom,('flu','vlp','vap'),BLOSSOM,61,None)).items():
    PARTS['fv2-race-'+name],PARTS['fv2-last-'+name]=play(fn,need,mix,seed,pre)
if __name__=='__main__': make(PARTS)
