# kenney-sounds.py: the games' recorded sounds, cut from Kenney's packs (assets/sfx/k-*.mp3).
#   python3 tools/kenney-sounds.py PACKS_DIR [outdir]
# Casino Audio, Impact Sounds, RPG Audio and Music Jingles by Kenney (kenney.nl): public domain, CC0, no credit
# needed. PACKS_DIR is the unpacked folder. Where a moment needs a tune, a whoosh or a deep tail
# Kenney has none of, that layer is drawn here. Needs numpy and ffmpeg.
import numpy as np, subprocess, sys, os, glob
SR=44100; SRC=sys.argv[1]; HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx'); OUT=sys.argv[2] if len(sys.argv)>2 else HERE
R=np.random.default_rng(13)
def read(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,np.float32).astype(float)
def ken(name):
    p=glob.glob(os.path.join(SRC,'**',name+'.ogg'),recursive=True); assert len(p)==1,(name,p); return read(p[0])
def band(x,lo=0,hi=0,o=2):
    n=len(x)*2; X=np.fft.rfft(x,n); f=np.fft.rfftfreq(n,1/SR)+1e-6; g=np.ones(len(f))
    if lo: g*=1/np.sqrt(1+(lo/f)**(2*o))
    if hi: g*=1/np.sqrt(1+(f/hi)**(2*o))
    return np.fft.irfft(X*g,n)[:len(x)]
def env(x,ms=4): w=int(ms*SR/1000); return np.sqrt(np.convolve(x**2,np.ones(w)/w,'same'))
def fade(x,a=.0015,r=.04):
    x=x.copy(); n=max(1,int(a*SR)); k=min(len(x),max(1,int(r*SR))); x[:n]*=np.linspace(0,1,n); x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2; return x
def hit(name,pre=.004,d=.3,lo=0,hi=0,rate=1.):
    """a Kenney hit cut to start `pre` s before its loudest moment: (samples, where the hit is)"""
    x=ken(name)
    if rate!=1: x=np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x)
    if lo or hi: x=band(x,lo,hi)
    k=int(env(x).argmax()); s=max(0,k-int(pre*SR)); y=x[s:k+int(d*SR)]; y=fade(y,min(.0015,pre/2+.0002),min(.05,len(y)/SR/3)); return y/np.max(np.abs(y)),(k-s)/SR
def new(d): return np.zeros(int(d*SR))
def put(m,x,at,g=1.):
    if isinstance(x,tuple): x,h=x; at-=h
    i=int(round(at*SR))
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(m)-i)
    if n>0: m[i:i+n]+=g*x[:n]
T=lambda d: np.arange(int(d*SR))/SR
def tri(f,d,g): t=T(d); return g*np.arcsin(np.sin(2*np.pi*f*t))*2/np.pi*np.minimum(t/.004,1)*np.exp(-t*5/d)
def thud(f0,f1,d,k): t=T(d); return fade(np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*26))/SR)*np.exp(-t*k))
def whoosh(d,lo,hi,peak):
    t=T(d); n=R.standard_normal(len(t)); y=np.zeros(len(t)); N=12
    for i in range(N): # a band that climbs
        c=lo*(hi/lo)**(i/(N-1)); w=np.exp(-((t/d*(N-1)-i)/1.3)**2); y+=band(n,c*.7,c*1.4)*w
    return y/np.max(np.abs(y))*np.interp(t,[0,peak,d],[0,1,0])**1.6
def hall(x,d,amt,dark):
    n=T(d); h=band(R.standard_normal(len(n))*np.exp(-n*6.9/d),120,dark); h/=np.sqrt((h**2).sum()); N=len(x)+len(h)
    y=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(h,N),N)[:len(x)]; return x+amt*y
def drive(x,a): return np.tanh(a*x)/np.tanh(a)
def loud(x): w=int(.05*SR); y=band(x,250); return 20*np.log10(np.sqrt(max(np.convolve(y**2,np.ones(w)/w,'same').max(),1e-12)))
def save(name,x,db,tail=.05,rate='80k'):
    """db: its loudest 50 ms above 250 Hz, which is what a phone plays"""
    x=band(x,55); x=np.tanh(x/np.abs(x).max()*1.3); x=fade(x,.0008,tail); x*=10**((db-loud(x))/20)
    if np.abs(x).max()>.92: sys.exit(f'{name}: {db} dB would clip, ask for {db-20*np.log10(np.abs(x).max()/.88):.0f}')
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',rate,'-map_metadata','-1',os.path.join(OUT,name+'.mp3')],input=x.astype('<f4').tobytes(),check=True)
    print(f'{name:14s}{len(x)/SR:5.2f}s  phone {loud(x):6.1f} dB  peak {np.abs(x).max():.2f}  {os.path.getsize(os.path.join(OUT,name+".mp3"))} bytes')
C5,E5,G5,C6,E6=523.25,659.25,783.99,1046.5,1318.5

# ── Stamp the Word ──
# a right word: a wooden handle and the paper under it, four takes in turn. Heard hundreds of times: short, round, no treble.
for i,(w,b) in enumerate([(0,1),(2,3),(4,2),(1,3)]):
    m=new(.17); put(m,hit(f'impactWood_light_00{w}',hi=3200),.006,.8); put(m,hit(f'bookPlace{b}',.003,.07,350,3000),.006,.42); put(m,tri(G5,.10,.09),.012); save(f'k-stamp-{i+1}',m,-22)
# a wrong word: the stamp slips on something soft. Dull, never a buzzer.
for i,(s,c) in enumerate([(1,1),(3,0),(4,3)]):
    m=new(.2); put(m,(drive(hit(f'impactSoft_medium_00{s}')[0],2.6),.004),.006,.8); put(m,hit(f'footstep_carpet_00{c}',hi=620),.006,.7); save(f'k-miss-{i+1}',band(m,150,1100),-24)
def slam(m,at,g=1.):
    put(m,hit('impactPlank_medium_001',d=.3),at,.8*g); put(m,hit('impactPunch_heavy_000',d=.3),at,.5*g); put(m,hit('bookPlace2',.004,.12,300,4500),at,.5*g)
m=new(.42); slam(m,.045); save('k-slam',m,-17)
m=new(.85); put(m,hit('impactPlank_medium_002',d=.3),.1,.8); put(m,hit('bookPlace1',.004,.12,300,4500),.1,.55); put(m,hit('impactWood_heavy_001'),.1,.4)
for i,f in enumerate((C5,E5,G5)): put(m,tri(f,.5,.17),.2+i*.05)
put(m,tri(C6*2,.35,.05),.34); save('k-seal',m,-19,.12)
m=new(.95); put(m,whoosh(.46,240,2000,.4),0,.32); slam(m,.42); put(m,thud(196,52,.45,8),.42,.4); save('k-open',m,-17,.12)
for n,r in (('k-tock',1.),('k-tock-hi',1.3348)):
    m=new(.32); put(m,hit('impactWood_medium_003',rate=r,hi=3000),.006,.8); put(m,(drive(hit('impactSoft_medium_002')[0],2),.004),.146,.34); save(n,m,-23)
m=new(1.15); put(m,hit('impactPlate_heavy_002',d=.35,hi=5000),.1,.6); put(m,hit('impactPlank_medium_002'),.1,.6)
for i,f in enumerate((C5,E5,G5,C6,E6)): put(m,tri(f,.5,.24),.22+i*.07)
save('k-best',m,-17,.15)
# the next verse: one page of a book
for i in (1,2,3):
    x=band(ken(f'bookFlip{i}'),200,9000); e=env(x,10); a=np.where(e>e.max()*.06)[0]; x=fade(x[max(0,a[0]-200):a[-1]+900],.006,.06); save(f'k-page-{i}',x/np.max(np.abs(x)),(-26,-23.5,-21)[i-1])   # the shorter, the louder: even to the ear after the limiter

# ── Impostor ──
m=new(.95); put(m,whoosh(.44,420,3000,.32),.16,.34); x=band(ken('card-slide-8'),300,7000); put(m,fade(x/np.max(np.abs(x))),.30,.18)
put(m,hit('card-place-1',.03,.12,0,6500),.62,.9); put(m,hit('card-slide-2',.02,.1,0,5000),.62,.4); put(m,thud(170,70,.3,15),.615,.35); save('k-card-in',hall(m,.5,.14,3500),-19,.12)
m=new(.5); put(m,hit('card-slide-7',.21,.1,250,7500),.24,.75); put(m,hit('card-place-4',.03,.08,0,6000),.24,.45); put(m,thud(200,95,.16,26),.236,.3); save('k-card-turn',hall(m,.4,.12,3500),-19,.1)
for i in (1,2,3):
    m=new(.44); put(m,hit(f'bookPlace{i}',.02,.13,0,3800),.1,.7); put(m,hit(f'impactPlank_medium_00{(0,1,3)[i-1]}'),.1,.55); save(f'k-vote-{i}',hall(m,.4,.16,2600),-19,.1)
m=new(.26); put(m,hit('metalLatch',.03,.12,300,6000),.045,.7); put(m,hit('impactWood_light_002',hi=2500),.045,.4); save('k-ready',m,-21)
# the old library
def far(x,d,amt): m=new(d); put(m,x,.03); return hall(m,1.5,amt,2400)
x=band(ken('bookFlip1'),300,7000); save('k-lib-page',far(fade(x/np.max(np.abs(x)),.01),1.5,.35),-22,.4)
x=ken('creak2'); save('k-lib-creak',far(fade(x/np.max(np.abs(x)),.02),1.7,.5),-21,.4)
save('k-lib-thud',far(hit('bookClose',.02,.2,0,1800)[0],1.4,.5),-19,.4)

# ── The race and the podium ──
m=read(os.path.join(HERE,'boom.mp3')); m=np.concatenate([m,new(.05)]); m/=np.max(np.abs(m)); k=int(env(m,10)[:int(.2*SR)].argmax())/SR
put(m,hit('impactPunch_medium_002',.012,.25),.03,.75); put(m,hit('impactPlank_medium_001',d=.25),.03,.4); save('k-boom',m,-14,.25)

# ── The bell at the top right (bell.js) ──
# v2.449.0: plucked strings, up the C major chord on opening (C E G), and on closing, softer, up again onto the high C. Until then opening
# was two notes and closing the same two falling (k-hello, k-bye), and the owner heard "a minor note" now and then: C and E alone
# leave it open which chord they belong to, and over music in A or E minor they read as minor. Now all three notes sound. The pair before that
# (v2.318.0) was a big church bell rung fast, and the owner found it "really eerie": its overtones stand a minor third
# and a semitone apart, so they rub against each other, and an echo drew that out. sweet() lets no such sound through again.
def pluck(f):
    """one plucked string from Kenney's Music Jingles (the last note of jingles_PIZZI07, a D with nothing beside it), at another pitch"""
    x=ken('jingles_PIZZI07'); x=x[int(.700*SR):]; x=np.interp(np.arange(0,len(x)-1,f/294.3),np.arange(len(x)),x); k=int(env(x)[:int(.1*SR)].argmax()); s=max(0,k-int(.012*SR))
    y=fade(x[s:],.002,.05); return y/np.max(np.abs(y)),(k-s)/SR
def sweet(name,x,hangs=.5):
    """no two strong overtones within a semitone and a half of each other at one moment, and gone in half a second"""
    k=int(.12*SR)
    for a in range(0,len(x)-k,k//2):
        X=np.abs(np.fft.rfft(x[a:a+k]*np.hanning(k),1<<17)); f=np.fft.rfftfreq(1<<17,1/SR); X[f<150]=0
        if X.max()<1e-3*len(x)**.5: continue
        p=[i for i in range(2,len(X)-2) if X[i]>X[i-1] and X[i]>=X[i+1] and X[i]>X.max()*.3 and X[i]>=X[max(0,i-22):i+23].max()]
        for i,j in zip(p,p[1:]): c=1200*np.log2(f[j]/f[i]); assert c>150 or c<25,(name,'rubs',round(f[i]),round(f[j]),round(c))
    e=env(x,10); assert e[int(hangs*SR):].max(initial=0)<e.max()*.06,(name,'hangs on'); return x
C4=261.63
m=new(.53)
for f,at,g in ((C5,.014,.85),(C4,.014,.5),(E5,.084,.85),(G5,.154,.62),(C5,.154,.45)): put(m,pluck(f),at,g)
put(m,hit('impactWood_light_002',.002,.03,300,2200),.014,.1); save('k-bell-in',sweet('k-bell-in',m),-24,.12)
m=new(.5)
for f,at,g in ((G5,.014,.85),(C5,.014,.4),(C6,.104,.8),(E5,.104,.4),(C5,.104,.15),(G5,.104,.45)): put(m,pluck(f),at,g)
put(m,tri(C6,.34,.3),.102)   # so high a string is gone in a moment: a soft tone holds the note the ear is to be left with
save('k-bell-out',sweet('k-bell-out',band(m,0,3200)),-28,.12)
# Stamp the Word, "time's up" (v2.394.0): two low brass notes over the stamp's own thump, down onto the home note, like the close
# of a match. It was that church bell too. Falling and low, so it is neither the win (four notes up) nor the bell in the corner.
def brass(f,d):
    """the held last note of jingles_SAX07 (a D with only its own overtones), at another pitch"""
    x=ken('jingles_SAX07')[int(.735*SR):]; x=np.interp(np.arange(0,len(x)-1,f/293.66),np.arange(len(x)),x)[:int(d*SR)]; return x/np.max(np.abs(x))*np.interp(np.arange(len(x))/SR,[0,.012,d*.45,d],[0,1,.62,0])
G3,D4,G4=196.,293.66,392.
m=new(1.12)
for f,g in ((G3,.5),(D4,.32),(G4,.42)): put(m,brass(f,.2),.12,g)
for f,g in ((C4/2,.42),(C4,.52),(G3,.3),(G4,.16)): put(m,brass(f,.72),.29,g)
sweet('k-over',m,hangs=1.03); put(m,hit('impactPunch_heavy_002'),.12,1.); put(m,hit('impactPlank_medium_002',d=.3),.12,.5); put(m,hit('impactPunch_medium_002',.004,.25),.29,.35); save('k-over',m,-17,.2)

# ── Walking about in one's own garage (walk3d.js, v2.560.0) ──
# soft soles: three takes in the house, three on the grass, square or sand before it. Heard at every step, so quiet and round.
for i in (1,2,3):
    m=new(.2); put(m,hit(f'footstep_carpet_00{i}',.012,.14,60,1500),.02,.9); put(m,hit(f'footstep_wood_00{i}',.012,.1,80,1100),.02,.4); save(f'k-walk-{i}',m,-30)
    m=new(.24); put(m,hit(f'footstep_grass_00{i}',.03,.17,120,3800),.036,.9); put(m,hit(f'footstep_carpet_00{i}',.012,.12,60,700),.036,.5); save(f'k-out-{i}',m,-31)

# ── Steps by what lies underfoot, out in the world (world-tracks.js, v2.907.0) ──
# as quiet as the grass above: soft soles on stone, a dull plank, snow that gives, sand that slides a little. Three takes each.
for i in (1,2,3):
    m=new(.2); put(m,hit(f'footstep_concrete_00{i}',.012,.12,90,2600),.03,.85); put(m,hit(f'footstep_carpet_00{i}',.012,.12,60,900),.03,.5); save(f'k-st-stone-{i}',m,-31)
    m=new(.22); put(m,hit(f'footstep_wood_00{i}',.012,.15,90,1900),.03,.9); put(m,hit(f'footstep_carpet_00{i}',.012,.12,60,700),.03,.4); save(f'k-st-wood-{i}',m,-31)
    m=new(.30); put(m,hit(f'footstep_snow_00{i}',.03,.22,160,4200),.04,.9); put(m,hit(f'footstep_carpet_00{i}',.012,.12,60,600),.05,.35); save(f'k-st-snow-{i}',m,-31)
    m=new(.28); put(m,hit(f'footstep_snow_00{i}',.03,.18,120,1900,rate=1.25),.04,.6); put(m,hit(f'footstep_grass_00{i}',.03,.16,120,2400),.045,.6); put(m,hit(f'footstep_carpet_00{i}',.012,.12,60,600),.05,.5); save(f'k-st-sand-{i}',m,-32)

# ── Friends together in a garage (visit-live.js, v2.692.0) ──
# knuckles on wood, never twice quite the same; the garage's door; two hands that meet; a photo
for n,(L) in enumerate((((.02,'impactWood_medium_000',.8),(.19,'impactWood_medium_001',1.),(.38,'impactWood_medium_003',.9)),((.02,'impactWood_medium_003',.9),(.22,'impactWood_medium_000',.75),(.42,'impactWood_medium_001',1.))),1):
    m=new(.62)
    for at,k,g in L: put(m,hit(k,.004,.2,0,3400),at,g)
    save(f'k-knock-{n}',hall(m,.8,.14,2600),-20,.08)
x=band(ken('doorOpen_2'),90,6000); save('k-door-up',fade(x/np.max(np.abs(x)),.004,.12),-23,.1)
for n,(a,b,c) in enumerate(((1,3,1),(4,0,3)),1):
    m=new(.24); put(m,hit(f'impactGeneric_light_00{a}',.003,.12),.03,1.); put(m,hit(f'impactGeneric_light_00{b}',.003,.12),.036,.7); put(m,hit(f'impactSoft_medium_00{c}',.003,.12),.03,.35); save(f'k-five-{n}',hall(m,.3,.16,3600),-19,.05)
m=new(.36); put(m,hit('metalClick',.004,.12,300,7000),.02,.8); put(m,hit('metalLatch',.004,.14,300,7000),.095,1.); save('k-shutter',m,-25,.05)

# ── Riding through the world (ride3d.js, v2.731.0) ──
# a light bump against somebody: cloth and a soft body, more "oops" than "ouch". Two takes.
for i,(s,c) in enumerate(((1,1),(3,3)),1):
    m=new(.26); put(m,hit(f'impactSoft_medium_00{s}',.004,.18,70,2600),.012,.9); put(m,hit(f'cloth{c}',.02,.16,300,4200),.03,.35); save(f'k-ride-bump-{i}',m,-26)
# two rides like bumper cars: a rubber thump that gives, and the wooden body behind it
for i in (1,2,3):
    m=new(.34); put(m,thud(190,92,.24,13),.01,.62); put(m,hit(f'impactPlank_medium_00{i}',.003,.2,120,2400),.012,.6); put(m,hit(f'impactSoft_heavy_00{i}',.004,.2,60,1800),.01,.75); save(f'k-ride-knock-{i}',m,-21)
# down again after a hilltop: springs, and what hangs on it rattles once
for i in (1,2):
    m=new(.32); put(m,hit(f'impactSoft_heavy_00{i+2}',.004,.2,50,900),.012,.95); put(m,hit(f'impactMetal_light_00{i}',.002,.12,500,2600),.05,.10); save(f'k-ride-thump-{i}',m,-26)
# onto the seat and off it again
m=new(.34); put(m,hit('cloth2',.03,.2,250,5000),.05,.55); put(m,hit('impactSoft_medium_002',.004,.16,70,1500),.12,.85); put(m,hit('handleSmallLeather',.01,.14,200,3000),.16,.3); save('k-ride-on',m,-27)
m=new(.34); put(m,hit('cloth4',.03,.2,250,5000),.05,.5); put(m,hit('footstep_carpet_003',.012,.14,60,1500),.16,.9); save('k-ride-off',m,-28)
# up into the wind
m=new(.8); put(m,whoosh(.74,260,1300,.3),.01,.8); put(m,hit('cloth1',.04,.25,200,3500),.06,.5); save('k-ride-lift',m,-26,.2)
# ── Fishing and the rental boats (fishing.js, boats.js, v2.720.0) ── the water is drawn here, reel and boards are Kenney's
def drop(f0,f1,d,g=1.): t=T(d); f=f0+(f1-f0)*np.minimum(t/(d*.55),1)**.7; return g*np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(t/.003,1)*np.exp(-t*7/d)
def wash(d,lo,hi,a=.012,k=3.): t=T(d); return band(R.standard_normal(len(t)),lo,hi)/3*np.minimum(t/a,1)*np.exp(-t*k*2.2/d)
def bubbles(m,at,n,span,f=(420,1100),g=.5):
    for i in range(n): c=f[0]+(f[1]-f[0])*R.random(); put(m,drop(c,c*1.7,.05+.05*R.random(),g*(.5+.5*R.random())),at+span*(i+R.random()*.8)/n)
def ticks(m,at,n,gap,g=.5,grow=1.):
    for i in range(n): put(m,hit('metalClick',.002,.035,900,7000,1+.12*(i%2)),at,g*(.75+.25*R.random())); at+=gap; gap*=grow
m=new(.62); put(m,whoosh(.34,500,3200,.2),.01,.55); put(m,hit('cloth1',.02,.14,500,5000),.05,.3); ticks(m,.2,9,.026,.34,1.12); save('k-fish-cast',m,-27,.08)
for i,(a,b) in enumerate(((430,980),(360,820)),1): m=new(.4); put(m,wash(.16,600,5200),.012,.5); put(m,drop(a,b,.13),.012,.9); bubbles(m,.10,3,.16,(600,1300),.28); save(f'k-fish-plop-{i}',m,-29,.1)
m=new(.62); put(m,drop(360,900,.12),.01,.9); put(m,wash(.18,500,4800),.01,.5); put(m,drop(420,1050,.11),.13,.9); put(m,tri(G5,.16,.34),.13); put(m,tri(C6,.26,.36),.25); save('k-fish-bite',m,-21,.12)
m=new(.5); ticks(m,.01,12,.030,.55,.96); put(m,whoosh(.3,700,2600,.16),.02,.25); put(m,tri(E5,.18,.16),.02); save('k-fish-hook',m,-25,.1)
m=new(.5); put(m,wash(.32,350,3600,.02),.01,.8); put(m,drop(300,640,.15),.03,.5); ticks(m,.02,8,.034,.4,1.05); save('k-fish-pull',m,-27,.12)
m=new(.42); ticks(m,.01,15,.017,.5,1.06); put(m,tri(E5,.10,.14),.02); put(m,tri(C5,.16,.14),.12); save('k-fish-slip',m,-27,.1)
for i in (1,2): m=new(.14); put(m,hit('metalClick' if i==1 else 'metalLatch',.002,.04,700,5200,1.1 if i==1 else 1.35),.006,.7); save(f'k-fish-tick-{i}',m,-38,.02)
m=new(1.25); put(m,wash(.6,300,5200,.02,2.2),.01,.8); bubbles(m,.10,7,.5,(420,1200),.3)
for k,(f,at) in enumerate(((C5,.10),(E5,.19),(G5,.28),(C6,.37))): put(m,tri(f,.5 if k==3 else .22,.36),at)
save('k-fish-out',hall(m,.5,.16,4200),-20,.2)
m=new(.8); [put(m,tri(f,.3,.34),at) for f,at in ((G5,.01),(C6,.11),(E6,.21))]; bubbles(m,.1,3,.25,(700,1300),.18); save('k-fish-kept',hall(m,.4,.16,4600),-22,.2)
m=new(.7); put(m,drop(340,760,.13),.05,.9); put(m,wash(.3,400,4200),.05,.7); bubbles(m,.2,4,.3,(400,900),.3); put(m,tri(G5,.16,.16),.02); put(m,tri(E5,.24,.16),.14); save('k-fish-back',m,-27,.14)
t=T(1.15); f=np.interp(t,[0,.10,.34,.40,.52,1.0],[E5,E5*1.02,E5,G5,G5*1.03,G5]); g=np.interp(t,[0,.05,.30,.37,.44,.85,1.1],[0,1,.8,.1,1,.7,0]); y=(np.sin(2*np.pi*np.cumsum(f)/SR)+.18*np.sin(4*np.pi*np.cumsum(f)/SR)+.05*band(R.standard_normal(len(t)),400,1600))*g; m=new(1.5); put(m,y,.01,.8); save('k-fish-call',hall(m,.9,.42,2600),-27,.3)
m=new(.7); put(m,hit('handleCoins',.02,.3,900,8000),.03,.35); put(m,tri(G5,.2,.3),.02); put(m,tri(C6,.4,.34),.12); save('k-fish-tip',hall(m,.4,.14,5000),-24,.15)
m=new(.55); put(m,hit('impactWood_medium_001',.004,.2,70,2400),.02,.8); put(m,hit('footstep_wood_002',.004,.16,80,3000),.15,.5); put(m,wash(.34,300,2600,.05),.12,.4); save('k-boat-on',m,-25,.12)
m=new(.5); put(m,hit('footstep_wood_003',.004,.16,80,3000),.02,.6); put(m,wash(.32,300,2600,.05),.05,.5); bubbles(m,.12,3,.2,(420,800),.22); save('k-boat-off',m,-26,.12)
for i,n in enumerate(('000','003'),1): m=new(.4); put(m,hit(f'impactWood_medium_{n}',.004,.22,60,1800),.02,.9); put(m,wash(.26,250,2200,.03),.04,.35); save(f'k-boat-bump-{i}',m,-25,.1)
# ── The village's tree (tree.js) ── all drawn here: water out of a can onto soft earth, and the tree that drinks and grows
m=new(2.25); t=T(2.05); f=.72+.18*np.sin(2*np.pi*3.1*t)+.10*np.sin(2*np.pi*7.7*t+1); g=np.interp(t,[0,.12,.35,1.72,2.05],[0,.5,1,.85,0]); put(m,band(R.standard_normal(len(t)),700,5200)/3*f*g,.02,.55); put(m,band(R.standard_normal(len(t)),180,700)/2*g,.10,.28); bubbles(m,.16,34,1.75,(620,1700),.16); save('k-tree-pour',m,-31,.25,'64k')
m=new(1.5); [put(m,whoosh(.5,1400,5200,.2),.02+.13*i,.20) for i in range(4)]; [put(m,tri(f,.62 if i==4 else .30,.30+.03*i),.05+.095*i) for i,f in enumerate((C5,E5,G5,C6,E6))]; save('k-tree-up',hall(m,.9,.22,5200),-24,.4)
# ── diving for pearls (reef.js) ── everything a little dull, as under water; the pearls ring clear
A4,D5=440.,587.33
def under(m,hi=1500): return band(m,40,hi)
m=new(1.7); put(m,wash(.5,250,4200,.02,2.4),.01,.7); bubbles(m,.18,16,1.0,(260,800),.42); m2=under(m,1900); put(m2,wash(.10,900,5000),.012,.45); save('k-dive-in',m2,-24,.35)
m=new(1.1); bubbles(m,.0,5,.22,(500,1200),.25); put(m,wash(.5,500,6500,.03,2.),.16,.85); put(m,drop(500,1150,.12),.20,.4); put(m,drop(620,1300,.10),.42,.25); save('k-dive-up',m,-26,.25)
for i in (1,2): m=new(1.3); bubbles(m,.02,9,.9,(230,560),.5); save(f'k-dive-breath-{i}',under(m,1100),-34,.3)
def bell(f,d,g): t=T(d); return g*sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*(4.2+k*1.5)/d) for k,a in ((1,1.),(2,.36),(3,.16),(4.2,.05)))*np.minimum(t/.003,1)
m=new(1.3); put(m,bell(C6,.9,.5),.02); put(m,bell(E6,.9,.4),.10); put(m,bell(G5*2,1.0,.34),.18); bubbles(m,.02,4,.3,(500,1100),.16); save('k-dive-pearl',hall(m,.8,.26,5200),-21,.3)
m=new(1.0); put(m,bell(C5,.9,.6),.01); put(m,tri(C5*2,.10,.08),.01); save('k-dive-set',hall(m,.8,.24,5000),-23,.3)
m=new(1.1); [put(m,bell(f,.55,.5),at) for f,at in ((G5,.01),(E5,.26))]; save('k-dive-low',hall(m,.5,.2,3000),-26,.25)
m=new(3.6)
for f,at,g in ((C5,.0,.5),(E5,.10,.45),(G5,.20,.45),(C6,.30,.55),(E6,.42,.45),(G5*2,.54,.40),(C6*2,.70,.32)): put(m,bell(f,2.2,g),at+.02)
for f in (C5/2,G5/2,C5,E5): put(m,bell(f,2.8,.34),.72)
bubbles(m,.6,18,1.6,(500,1500),.12); save('k-dive-gate',hall(m,1.8,.34,5600),-18,.8)
# the quiet under water: a slow rush that closes on itself after twelve seconds, .2 s more at both ends for the loop
n=12*SR; f=np.fft.rfftfreq(n,1/SR); X=np.exp(2j*np.pi*R.random(len(f)))/np.sqrt(1+(f/220)**4)*(f>45)*np.sqrt(f/(f+90)); y=np.fft.irfft(X,n); t=np.arange(n)/SR; y=y/np.abs(y).max()*(.72+.28*np.sin(2*np.pi*t/6))
for k in range(16): d=drop(260+260*R.random(),520+380*R.random(),.08+.05*R.random(),.10); i=int((k+R.random()*.7)/16*n); j=(i+np.arange(len(d)))%n; y[j]+=d
save('k-dive-sea',np.concatenate([y[-int(.2*SR):],y,y[:int(.25*SR)]]),-30,.0,'48k')
