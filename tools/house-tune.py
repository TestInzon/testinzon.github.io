# "Home Sweet Shell", the music of My house: one tune, played by ten bands, one for each character's home.
# The owner, 25 Dec 2026: "maybe the my house should have a background music?", "based on the avatar's theme".
# All ten have the same speed, the same bars and the same length, so when another character comes in, the next
# band goes on at the very note where the last one stopped. The hook is a cousin of Stamp by Stamp's (the same
# four steps up, in C). Bar 16 belongs to the home: there everybody stops for its joke.
#   hs-<home>        the loop, 104 a minute, 24 bars, 55.4 s
#   hs-<home>-pose   a pose: two quick steps up, the chord lands at 0.29 s
#   hs-<home>-col    a new colour: it lands at 0.58 s
#   hs-<home>-acc    a new accessory: it lands at 1.15 s
#   hs-<home>-ride   a new vehicle: it lands at 1.73 s
#   hs-grand         choir, bells and wind on top of the last one, for the dearest
# No credit needed: the recordings are the ones band.py names, all CC0; the small sounds of a place are drawn here.
#   BAND_SAMPLES=/a/folder python3 tools/house-tune.py [hs-koala ...]
import os, sys
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'race-day-maps.py')).read(); exec(src[:src.index('# ---------------------------------------------------------------- the maps')])
BPM=104; BARS=24; BT=60/BPM
A1=[('G4',1),('C5',1.5),('D5',.5),('E5',1), ('D5',1.5),('B4',.5),('G4',2), ('A4',1),('C5',1),('E5',.5),('D5',.5),('C5',1), ('B4',.5),('C5',.5),('D5',2),(None,1),
    ('G4',1),('C5',1.5),('D5',.5),('E5',1), ('G5',1.5),('E5',.5),('C5',2), ('D5',.5),('E5',.5),('F5',1),('A4',1),('D5',1), ('B4',1.5),('A4',.5),('G4',1),(None,1)]
B1=[('A5',1.5),('G5',.5),('F5',1),('C5',1), ('G5',1.5),('F5',.5),('D5',1),('B4',1), ('E5',.5),('G5',.5),('B5',1),('G5',2), ('A5',1),('G5',.5),('E5',.5),('C5',2),
    ('F5',1.5),('E5',.5),('D5',1),('F5',1), ('G5',1),('F5',.5),('E5',.5),('D5',1),('B4',1), ('C5',1),('E5',1),('G5',2)]                 # seven bars: the eighth is the home's own
A2=A1[:20]+[('G5',1.5),('E5',.5),('C5',2), ('F5',1),('E5',.5),('D5',.5),('B4',1),('D5',1), ('C5',3),(None,1)]
assert [sum(e[1] for e in x) for x in(A1,B1,A2)]==[32,28,32]
CH=[('C','C'),('Em','Em'),('F','F'),('G','G'),('C','C'),('Am','Am'),('Dm','Dm'),('G','G'), ('F','F'),('G','G'),('Em','Em'),('Am','Am'),('Dm','Dm'),('G','G'),('C','C'),('G','G'),
    ('C','C'),('Em','Em'),('F','F'),('G','G'),('C','C'),('Am','Am'),('Dm','G'),('C','C')]
SC=[0,2,4,5,7,9,11]
def below(seq,st=2):
    """the second voice: two (or five) steps of the scale under the tune"""
    o=[]
    for e in seq:
        if e[0] is None: o.append(e); continue
        m=midi(e[0]); i=SC.index(m%12)+7*(m//12)-st; o.append((SC[i%7]+12*(i//7),e[1]))
    return o
RT={'C':48,'D':50,'E':40,'F':41,'G':43,'A':45}
def rt(c): return RT[c[0]]
def tr3(c,base=60): r=rt(c); return sorted(((x-base)%12)+base for x in(r,r+(3 if c.endswith('m') else 4),r+7))
def add(k,path,pat,up=None,keep=None,far=.6,sec=6):
    """an instrument whose octave is found by listening; up says it outright, for bells and the like"""
    if k in _I: return
    I=Inst(path,pat,up=0,keep=keep,sec=sec)
    if up is None:
        off=[a for a in(pitch(load(next(iter(L.values()))[0],6),28,3600)-m for m,L in I.z.items()) if a==a]; up=int(round(np.median(off)/12)*12)
        I.z={m+up:L for m,L in I.z.items()}
        for m,L in I.z.items():
            for l in L.values():
                for f in l: e=pitch(load(f,6),28,3600)-m; TUNE[f]=e if abs(e)<far else 0
    else:                                                   # struck and plucked things: the loudest tone near the written one says how far off it is; none there, no use
        z={}
        for m,L in I.z.items():
            for v,l in L.items():
                for f in l:
                    e=near(load(f,6),m+up)
                    if e is not None: TUNE[f]=e; z.setdefault(m+up,{}).setdefault(v,[]).append(f)
        if z: I.z=z
        else: I.z={m+up:L for m,L in I.z.items()}
    _I[k]=I
def near(x,m):
    y=x.mean(1)[1500:1500+32768]; y=y*np.hanning(len(y)); F=np.abs(np.fft.rfft(y,1<<18)); f=np.fft.rfftfreq(1<<18,1/SR); q=(f>440*2**((m-.8-69)/12))&(f<440*2**((m+.8-69)/12)); i=np.argmax(F*q); return None if F[i]<.35*F[f>60].max() else 69+12*np.log2(f[i]/440)-m
Q=S+'VCSL/'; EB=Q+'Aerophones/Edge-blown Aerophones/'; ZI=Q+'Chordophones/Zithers/'; PL=Q+'Idiophones/Plucked Idiophones/'; TX=Q+'Electrophones/TX81Z/'; W=V+'Woodwinds/'
BANDS=dict(
  pno=(ZI+'Upright Piano, Knight/Sustains',r'Player_vl(?P<v>\d)_rr(?P<r>\d)_'+NAME+r'\.'), fm=(TX+'FM Piano',r'FMPiano_'+NAME+r'_vl(?P<v>\d)'), clv=(TX+'Clavisynth',r'Clavisynth_'+NAME+r'_vl(?P<v>\d)'),
  hps=(ZI+'Harpsichord, English/Sustains/Normal',r'ZuckermannKitHarpsi_Normal_Sus_'+NAME), dtr=(ZI+'Dan Tranh/Normal',NAME+r'_(?P<v>mf|f|ff)_'), dtv=(ZI+'Dan Tranh/Vibrato',NAME+r'_vib_(?P<v>mf|f|ff)_'),
  stk=(Q+'Chordophones/Composite Chordophones/Strumstick/Finger',r'Strumstick_Finger_Str\d_Main_'+NAME+r'_vl(?P<v>\d)_rr(?P<r>\d)'),
  oca=(EB+'Ocarina, Typical/Sustains/SusVib',r'StdOcarina_SusVib_'+NAME), ocs=(EB+'Ocarina, Small/Staccato',r'ocarina_'+NAME+r'_staccato'), rec=(EB+'Baroque Alto Recorder/SusVib',r'AltRecorder_SusVib_'+NAME), ret=(EB+'Baroque Tenor Recorder/SusVib',r'TenRecorder_SusVib_'+NAME),
  hrm=(Q+'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Vib',r'Hohner-Special20_Vib_'+NAME), sax=(Q+'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato',r'BrettTenor_Vib_Main_'+NAME), saxs=(Q+'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato',r'BrettTenor_Staccato_Main_'+NAME+r'_vl(?P<v>\d)_rr(?P<r>\d)'),
  kal=(PL+'Kalimba, Tanzania',r'MBira3_pluck_Main_'+NAME), kak=(PL+'Kalimba, Kenya',r'Mbira6_Normal_MainSpirit_'+NAME),
  vib=(I+'Vibraphone/Soft Mallets',r'Vibes_soft_'+NAME+r'_v(?P<v>\d)'), vih=(I+'Vibraphone/Hard Mallets',r'Vibes_hard_'+NAME+r'_v(?P<v>\d)'), xyl=(I+'Xylophone/Hard Mallets',r'Xylo_Hard_'+NAME+r'_(?P<v>pp|ff)'), bal=(I+'Balafon/Hard Mallet',r'EthnicXylo_hardM_'+NAME+r'_vl(?P<v>\d)'),
  bsn=(W+'Bassoon/vib',r'PSBassoon_'+NAME+r'_v(?P<v>\d)'), bsns=(W+'Bassoon/stac',r'PSBassoon_'+NAME+r'_v(?P<v>\d)_rr(?P<r>\d)'), clas=(W+'Clarinet/stac',r'DCClar_stac_'+NAME+r'_v(?P<v>\d)_rr(?P<r>\d)'), flus=(W+'Flute/stac',r'LDFlute_stac_'+NAME+r'_v(?P<v>\d)_rr(?P<r>\d)'),
  tpm=(B+'Trumpet/harmonM-sus',r'Sum_SHTrumpet_harmonM-sus_'+NAME+r'_v(?P<v>\d)'), obo=(W+'Oboe/Vib',r'Oboe_Vib_'+NAME+r'_v(?P<v>\d)'))
FIX=dict(xyl=12,vib=12,vih=12,kak=12,kal=12,cbp=12,clv=0)
BANDS['cbp']=(ST+'Solo Contrabass/Pizz',r'BKCtbss_Pizz_'+NAME+r'_v(?P<v>\d)')
def have(k):
    if k in _I or k in defs(): return
    if k in MORE and k not in BANDS: return bring(k)
    p,q=BANDS[k]; add(k,p,q,up=FIX.get(k))
class Home:
    """a song that swings: every place in the bar is bent the same way for everybody"""
    def __init__(h,seed,swing=0,bars=BARS): h.s=Song(BPM,bars,seed); h.w=swing; h.bars=bars
    def at(h,b):
        """eighths: the second of two comes late"""
        i=np.floor(b); f=b-i; w=.5+h.w; return i+(f/.5*w if f<.5 else w+(f-.5)/.5*(1-w))
    def p(h,bus,k,seq,bar=0,tr=0,g=1,pan=0,v=.8,leg=1,rel=.12,early=0,att=0,vib=0,human=.004):
        have(k); t=bar*4
        for e in seq:
            d=e[1]
            if e[0] is not None: a,b=h.at(t),h.at(t+d); h.s.play(bus,k,[(e[0],b-a)+tuple(e[2:3])],start=a,tr=tr,g=g,pan=pan,v=v,leg=leg,rel=rel,early=early,att=att,vib=vib,human=human)
            t+=d
    def pat(h,bus,hit,line,bars,v=.8,g=1,pan=0,**k):
        L=line.replace(' ',''); n=len(L)//16
        for j,b in enumerate(bars):
            for i in range(16):
                c=L[i+16*(j%n)]
                if c in 'xXo': h.s.hit(bus,hit,h.at(b*4+i/4),{'x':v,'X':min(.99,v*1.2),'o':v*.5}[c],g,pan,**k)
    def x(h,bus,y,beat,g=1,pan=0): h.s.put(bus,y.astype(np.float32) if y.ndim==2 else np.stack([y,y],1).astype(np.float32),h.at(beat),g,pan,0,.0005)
    def chords(h,bars): return [(b,q,CH[b%24][q]) for b in bars for q in(0,1)]
    def comp(h,bus,k,bars,where,base=60,g=1,pan=.3,v=.7,leg=.6,rel=.08,n=3,ln=.5,human=.006):
        """chords on the given beats of a bar"""
        for b in bars:
            for t in where: h.p(bus,k,[(tr3(CH[b%24][int(t>=2)],base)[:n],ln)],bar=b+t/4,g=g,pan=pan,v=v,leg=leg,rel=rel,human=human)
    def arp(h,bus,k,bars,shape,base=60,g=1,pan=.3,v=.7,leg=1.5,rel=.2,step=.5):
        for b in bars:
            for i,q in enumerate(shape):
                if q is None: continue
                c=CH[b%24][int(i*step>=2)]; t=tr3(c,base); h.p(bus,k,[(t[q%3]+12*(q//3),step)],bar=b+i*step/4,g=g*(1 if i%4==0 else .82),pan=pan,v=v,leg=leg,rel=rel)
    def hold(h,bus,k,bars,base=60,g=1,pan=.2,v=.6,att=.05,rel=.35,n=3):
        for b in bars:
            a,c=CH[b%24]; L=[(a,0,4)] if a==c else [(a,0,2),(c,2,2)]
            for q,t,d in L: h.p(bus,k,[(tr3(q,base)[:n],d)],bar=b+t/4,g=g,pan=pan,v=v,leg=1.02,rel=rel,early=.05,att=att)
    def bass(h,k,bars,steps,g=1,v=.8,leg=.85,rel=.06,low=28,bus='bass',tr=0):
        """steps: (beat, 'r' root, '5' fifth, 'o' octave, '3' third, 'n' step into the next chord, length)"""
        for b in bars:
            for t,w,d in steps:
                c=CH[b%24][int(t>=2)]; r=rt(c)-12; r=r if r>=low else r+12; r=r-12 if r-12>=low else r; f=r+7; nx=rt(CH[(b+1)%24][0])-12; nx=nx if nx>=low else nx+12; nx=nx-12 if nx-12>=low else nx
                m={'r':r,'5':f if f<=low+16 else f-12,'o':r+12,'3':r+(3 if c.endswith('m') else 4),'n':nx-1 if nx-1!=r else nx+2,'6':r+9}[w]; h.p(bus,k,[(m+tr,d)],bar=b+t/4,g=g,v=v,leg=leg,rel=rel)
# ---------------------------------------------------------------- the small sounds of a home, drawn from numbers
rg=np.random.default_rng(77)
def T(sec): return np.arange(int(sec*SR))/SR
def nz(sec,lo,hi,seed=0):
    n=int(sec*SR); f=np.fft.rfftfreq(n,1/SR); y=np.fft.irfft(np.fft.rfft(np.random.default_rng(seed+1).normal(0,1,n))*np.exp(-((np.log2(np.maximum(f,1))-np.log2(np.sqrt(lo*hi)))/(np.log2(hi/lo)/2))**4),n); return y/np.abs(y).max()
def snip(seed=0): t=T(.16); y=np.zeros(len(t)); a=nz(.16,5200,11000,seed); y+=a*np.exp(-t/.012); k=int(.055*SR); y[k:]+=.8*(a[:-k]*np.exp(-t[:-k]/.009)); y+=.25*np.sin(2*np.pi*4300*t)*np.exp(-t/.02); return y*.4
def dryer(sec): t=T(sec); e=np.minimum(t/.25,1)*np.clip((sec-t)/.35,0,1); return (nz(sec,350,2600,3)*.5+.12*np.sin(2*np.pi*np.cumsum(180+60*np.minimum(t/.4,1))/SR)+.06*np.sin(2*np.pi*np.cumsum(360+120*np.minimum(t/.4,1))/SR))*e*.5
def snore(sec=1.5):
    t=T(sec); u=t/sec; inn=np.clip(u/.45,0,1)*(u<.5); out=np.clip((1-u)/.4,0,1)*(u>=.55); rat=(.5+.5*np.sin(2*np.pi*np.cumsum(24+6*u)/SR))**3
    return nz(sec,220,900,5)*inn*rat*.7+nz(sec,900,3200,6)*out*.22+.16*np.sin(2*np.pi*np.cumsum(520+240*np.clip((u-.55)/.4,0,1))/SR)*out
def alarm(sec=1.1):
    """an old alarm clock under a pillow: a hammer between two bells"""
    t=T(sec); y=np.zeros(len(t))
    for i in range(int(sec*19)):
        k=int(i/19*SR); q=t[:len(t)-k]; f=(2350,2610)[i%2]; y[k:]+=(np.sin(2*np.pi*f*q)+.5*np.sin(2*np.pi*f*2.71*q))*np.exp(-q/.07)
    return y/np.abs(y).max()*np.clip((sec-t)/.1,0,1)*.35
def slide(a,b,sec,g=.3):
    t=T(sec); u=t/sec; f=440*2**((a+(b-a)*(u**1.3)-69)/12); e=np.minimum(t/.03,1)*np.clip((sec-t)/.05,0,1); return (np.sin(2*np.pi*np.cumsum(f*(1+.006*np.sin(2*np.pi*6*t)))/SR)+.12*nz(sec,1500,5000,8))*e*g
def blub(f=500,sec=.12): t=T(sec); return np.sin(2*np.pi*np.cumsum(f*(1+1.3*(t/sec)**2))/SR)*np.minimum(t/.006,1)*np.exp(-t/(sec*.4))*.4
def bubbles(n=9,span=1.1,seed=0):
    r=np.random.default_rng(seed); y=np.zeros(int((span+.3)*SR)); 
    for i in range(n): b=blub(r.uniform(300,1100)*(1+.6*i/n),r.uniform(.07,.16))*r.uniform(.4,1); k=int((i/n)**.8*span*SR+r.uniform(0,.04)*SR); y[k:k+len(b)]+=b[:len(y)-k]
    return y
def breath(sec=1.0): t=T(sec); u=t/sec; return nz(sec,900,4200,9)*np.sin(np.pi*np.clip(u,0,1))**1.5*.35*(1+.4*np.sin(2*np.pi*31*t))
def ping(f=1046.5,sec=2.2): t=T(sec); y=np.sin(2*np.pi*f*t)*np.exp(-t/.5)*np.minimum(t/.004,1); o=y.copy(); [o.__setitem__(slice(int(d*SR),None),o[int(d*SR):]+y[:len(y)-int(d*SR)]*a) for d,a in((BT*.75,.4),(BT*1.5,.2),(BT*2.25,.1)) if d<sec-.05]; return o*.35
def pour(sec=1.6):
    r=np.random.default_rng(4); t=T(sec); u=t/sec; y=nz(sec,700,3000,11)*.18*np.sin(np.pi*u)**.6
    for i in range(int(sec*26)): k=int(r.uniform(0,.92)*len(t)); b=blub((520+620*k/len(t))*r.uniform(.85,1.2),.06)*r.uniform(.2,.6); y[k:k+len(b)]+=b[:len(y)-k]
    return y
def clink(f=2637): t=T(.9); return (np.sin(2*np.pi*f*t)*np.exp(-t/.22)+.6*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.09)+.3*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.04))*np.minimum(t/.001,1)*.25
def boing(f=130,up=1.0,sec=.8):
    """a spring let go: a low twang whose shake dies away"""
    t=T(sec); w=11*np.exp(-t/.5)+4; m=1+.42*np.exp(-t/.28)*np.sin(2*np.pi*np.cumsum(w)/SR)+up*.5*(1-np.exp(-t/.3)); y=np.zeros(len(t)); ph=2*np.pi*np.cumsum(f*m)/SR
    for k in range(1,14): y+=np.sin(k*ph)/k**.9*np.exp(-t*(2.2+k*.5))
    return y*np.minimum(t/.003,1)*.3
def saw(n=4,step=.19):
    y=np.zeros(int((n*step+.1)*SR))
    for i in range(n): a=nz(step*.9,1100 if i%2 else 1500,5200 if i%2 else 6500,20+i); u=np.linspace(0,1,len(a)); a=a*np.sin(np.pi*u)**.7*(.6+.4*np.sign(np.sin(2*np.pi*95*T(step*.9)[:len(a)]))); k=int(i*step*SR); y[k:k+len(a)]+=a*.35
    return y
def gong(f=1180,n=3,step=.17):
    """the bell beside a ring"""
    y=np.zeros(int((n*step+1.3)*SR))
    for i in range(n): t=np.arange(len(y)-int(i*step*SR))/SR; y[int(i*step*SR):]+=sum(a*np.sin(2*np.pi*f*q*t)*np.exp(-t/d) for q,a,d in((1,1,.55),(1.51,.6,.4),(2.33,.5,.25),(3.6,.35,.12),(5.1,.25,.06)))
    return y*.16
def flash():
    """a camera: the shutter, and the whine of the lamp loading again"""
    t=T(.5); y=nz(.5,2500,9000,31)*(np.exp(-t/.012)+.7*np.exp(-np.maximum(t-.07,0)/.012)*(t>.07)); return y*.5
def laugh(seed=0,n=6,f=420,step=.12):
    """a kookaburra has to laugh at its own joke: short notes that climb and fall over each other"""
    r=np.random.default_rng(seed); y=np.zeros(int((n*step+.25)*SR))
    for i in range(n):
        L=.105; t=T(L); u=t/L; q=f*(1+.5*np.sin(np.pi*i/(n-1)))*r.uniform(.96,1.05); fr=q*(1+.35*np.sin(np.pi*u)); z=np.zeros(len(t)); ph=2*np.pi*np.cumsum(fr)/SR
        for k,a in enumerate((1,.8,.65,.35,.2,.1),1): z+=a*np.sin(k*ph)
        z=(z+nz(L,900,3500,40+i)*.5)*np.sin(np.pi*u)**.6; k=int(i*step*SR); y[k:k+len(z)]+=z*.13*(1 if i%2==0 else .75)
    return y
def R1(p): return Hits(G(p),layer='zzz')
def tools(): return dict(dr(),bd=BD(),sc=SOLOCLAP(),sh=TSH(),sn=SN2(),wb=R1(I+'Woodblock/wood_click*.wav'),clv=perc('Claves1*'),shk=R1(I+'Shaker, Small/*.wav'),cab=R1(I+'Cabasa/Cabasa1_Hit*.wav'),guf=R1(I+'Guiro/Guiro_Fast*.wav'),guh=R1(I+'Guiro/Guiro_Hit*.wav'),caj=R1(I+'Cajon/Cajon_hit1_f*.wav'),cajs=R1(I+'Cajon/Cajon_hit3_f*.wav') if G(I+'Cajon/Cajon_hit3_f*.wav') else R1(I+'Cajon/Cajon_hit2_f*.wav'),
    bh=Hits(G(Q+'Membranophones/Struck Membranophones/Bongos/BongoH_Hit1*.wav'),layer=r'_v(\d)_'),bl=Hits(G(Q+'Membranophones/Struck Membranophones/Bongos/BongoL_Hit1*.wav') or G(Q+'Membranophones/Struck Membranophones/Bongos/*.wav'),layer=r'_v(\d)_'),co=perc('Conga-HitN*'),qn=perc('Quinto-HitN*'),fd=R1(Q+'Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hand*.wav'),
    tri=TRI(),fc=R1(I+'Finger Cymbals/*.wav'),anv=Hits(G(I+'Anvil/Anvil_Hit1*.wav'),layer=r'_v(\d)_'),brk=Hits(G(I+'Brake Drum/BrakeDrum1_Hammer*.wav'),layer=r'_v(\d)_'),slp=R1(I+'Slapstick/*.wav'),rat=R1(I+'Ratchet/Ratchet1_Crank*.wav'),cow=perc('Cowbell1*'),sld=R1(I+'Slit Drum/LogDrumLo*.wav') if G(I+'Slit Drum/LogDrumLo*.wav') else R1(I+'Slit Drum/*.wav'),
    bt=R1(I+'Bell Tree/Stroke/*.wav'),chm=CHIMES(),rim=RIM(),hhp=HH(),flx=R1(I+'Flexatone/*.wav'),rd=RD(),hb=R1(I+'Hand Bells, Nepalese/*.wav'),trn=R1(EB+'Train Whistle, Toy/*Double*.wav'))
# how loud each player stands in the room; the parts that a home shares
MX=dict(lead=(1,-9,[(180,-12),(700,0),(3000,1),(9000,-3)]),lead2=(-3,-9,[(180,-12),(700,0),(3000,1),(9000,-3)]),second=(-5,-9,[(180,-12),(700,0),(3000,0),(9000,-4)]),bass=(-1,-26,[(35,-6),(60,1),(130,2),(400,-1),(1500,2),(6000,-8)]),comp=(-6,-11,[(150,-8),(700,0),(3000,0),(9000,-3)]),comp2=(-8,-10,[(180,-10),(1000,0),(6000,0)]),pad=(-9,-8,[(150,-8),(800,0),(5000,-4)]),
    kick=(-4,-24,[(40,0),(70,2),(250,-3),(2000,1),(4000,4)]),snare=(-9,-13,[(150,-6),(4000,1)]),hat=(-14,-18,[(500,-24),(2500,0),(14000,-3)]),wood=(-9,-12,[(200,-8),(1500,0),(6000,1)]),hands=(-7,-13,[(80,-4),(300,0),(4000,2)]),fx=(-5,-9,[(120,-20),(400,0),(9000,-2)]),spark=(-10,-6,[(500,-18),(2000,0),(12000,-2)]),crash=(-13,-10,[(200,-30),(600,-6),(5000,-2),(16000,-5)]),toms=(-6,-11,[(60,0),(110,2),(400,-1),(3000,6)]),horn=(-4,-9,[(120,-10),(600,0),(5000,-1)]))
def done(h,mix=None,target=-19,sec=1.1,bright=6000,ride=None): m=dict(MX,**(mix or {})); return h.s,level(h.s,m,room(h.s.n,sec,bright),target,ride)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'house-bands.py')).read())
if __name__=='__main__': run()
