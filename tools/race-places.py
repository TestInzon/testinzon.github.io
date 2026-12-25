# race-places.py — the sound of each race map in Fast & Victorious. The owner, 25 Dec
# 2026: "in the maps it must be immersive so if it's music, things flying in the air,
# animals and people being around, birds flying (but in the Mountain maybe no animals
# but just many fruitful trees)". Drawn by code, nothing sampled, no credit.
#   rp-circuit   the stands murmuring and cheering far off, flags, an airship high up
#   rp-mountain  a waterfall, a brook, wind in the leaves like far voices, fruit
#                dropping in the grass. No animal of any kind.
#   rp-outback   a dry wind, cicadas, cockatoos a long way off
#   rp-beach     the surf coming in, gulls
#   rp-harvest   wheat in the wind, sparrows, people calling far off
#   rp-city      the hum of the streets, cars, a train going over a bridge
#   rp-blossom   a stream, a light wind, a wooden wind chime, magpies
# Every loop is a circle: noise is filtered round the end, and whatever starts near the
# end goes on at the start, so there is no seam to hear. No animal like the five old
# avatars. Nothing has a key, so it sits under any music a player picked.
#   python3 tools/race-places.py [out dir]     needs numpy and ffmpeg
import numpy as np, subprocess, sys, os
SR=32000; D=28; N=D*SR; t=np.arange(N)/SR; rng=np.random.default_rng(1225)
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx')
T=lambda d: np.arange(int(d*SR))/SR
def band(x,lo=None,hi=None,k=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones(len(f))
    if lo: g/=np.sqrt(1+(lo/np.maximum(f,1e-3))**(2*k))
    if hi: g/=np.sqrt(1+(f/hi)**(2*k))
    return np.fft.irfft(X*g,len(x))
def hiss(lo,hi,k=2): x=band(rng.standard_normal(N),lo,hi,k); return x/x.std()
def wide(lo,hi,k=2,mono=.4): m=hiss(lo,hi,k); return np.stack([m*mono+hiss(lo,hi,k)*(1-mono) for _ in range(2)],1)
def slow(parts,floor=0.0):        # a wave that comes round: whole turns only
    x=sum(a*np.sin(2*np.pi*(c*t/D)+p) for c,a,p in parts); x=(x-x.min())/(x.max()-x.min()); return (floor+(1-floor)*x)[:,None]
def put(b,x,at,g=1.0,pan=0.0):    # round the end
    if x.ndim==1: a=(pan+1)*np.pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)],1)
    np.add.at(b,(int(at*SR)+np.arange(len(x)))%N,x*g)
def far(x,sec=1.8,wet=.6,hi=2600): # the air between: a tail, and no sharp edge
    n=N; ir=np.zeros((n,2)); q=int(sec*SR)
    for c in range(2): ir[:q,c]=band(rng.standard_normal(q),200,hi)*np.exp(-T(sec)[:q]/(sec/5))
    ir/=np.sqrt((ir**2).sum(0)); W=np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(ir,axis=0),n,axis=0)
    return x*(1-wet)+W*wet
def chirp(d,fs,g=1,noise=0):       # a whistle through the given pitches
    q=T(d); f=np.interp(q/d,np.linspace(0,1,len(fs)),fs); x=np.sin(2*np.pi*np.cumsum(f)/SR)
    if noise: x=x*(1-noise)+band(rng.standard_normal(len(q)),min(fs)*.8,max(fs)*1.2)*3*noise
    return x*np.sin(np.pi*np.clip(q/d,0,1))**.7*g
def voices(n,lo=95,hi=230,rate=4.2,dens=.55):   # people talking, too far to make out: a pulse, two vowels, syllables
    b=np.zeros((N,2))
    for _ in range(n):
        f0=rng.uniform(lo,hi); at=rng.uniform(0,D); p=rng.uniform(-.8,.8); left=rng.uniform(2,6)
        while left>0:
            d=rng.uniform(.6,1.4)/rate; q=T(d); f=f0*(1+rng.uniform(-.12,.16)*q/d); ph=np.cumsum(f)/SR; x=sum(np.sin(2*np.pi*k*ph)/k for k in range(1,12))
            f1,f2=rng.choice([(320,2100),(550,1750),(720,1150),(480,900),(620,1300)]); y=band(x,f1*.7,f1*1.3)+.45*band(x,f2*.85,f2*1.15)
            if rng.random()<dens+.3: put(b,y*np.sin(np.pi*q/d)**.8,at,rng.uniform(.4,1),p)
            at+=d*rng.uniform(.9,1.25); left-=d
    return b/(b.std()+1e-9)
def cheer(d,n=60,lo=180,hi=420):   # a stand on its feet, a long way off
    q=T(d); x=np.zeros(len(q)); 
    for _ in range(n):
        f=rng.uniform(lo,hi); s=rng.uniform(0,d*.3); e=np.clip((q-s)/.35,0,1)*np.clip((d-q)/(d*.55),0,1); f=f*(1+.12*np.sin(np.pi*np.clip((q-s)/1.2,0,1))+.01*np.sin(2*np.pi*rng.uniform(4,7)*q)); ph=np.cumsum(f)/SR
        x+=sum(np.sin(2*np.pi*k*ph)/k for k in range(1,7))*e
    x=band(x,380,1700)/n**.5; x+=band(rng.standard_normal(len(q)),700,3000)*np.clip(q/.5,0,1)*np.clip((d-q)/(d*.6),0,1)*.5; return x
def drops(rate,f=(420,1500),b=None,pan=.6):   # running water, bubble by bubble
    b=np.zeros((N,2)) if b is None else b
    for _ in range(int(rate*D)):
        q=T(rng.uniform(.02,.07)); f0=np.exp(rng.uniform(np.log(f[0]),np.log(f[1]))); put(b,np.sin(2*np.pi*np.cumsum(f0*(1+.5*q/q[-1]))/SR)*np.exp(-q/(q[-1]/4))*np.minimum(q/.002,1),rng.uniform(0,D),rng.uniform(.1,1)**2,rng.uniform(-pan,pan))
    return b
def norm(x): return x/(np.abs(x).max()+1e-9)
R={}
def place(fn): R[fn.__name__]=fn; return fn
@place
def circuit():
    m=far(voices(170),1.4,.45,3600)*.5*(.75+.25*slow([(2,1,0),(3,.6,1)])); c=np.zeros((N,2))
    for at,p,g in((3.5,-.5,.9),(12.8,.55,1),(21.6,-.1,.75)): put(c,cheer(4.2),at,g,p)
    fl=np.zeros((N,2))
    for p in(-.75,.7):
        at=0
        while at<D: d=rng.uniform(.07,.16); q=T(d); put(fl,band(rng.standard_normal(len(q)),180,900)*np.exp(-q/(d/3))*np.minimum(q/.006,1),at,rng.uniform(.3,1)*(.4+.6*np.sin(np.pi*at/D*3+p)**2),p); at+=rng.uniform(.13,.34)
    hum=sum(a*np.sin(2*np.pi*round(f*D)/D*t) for f,a in((61,1),(61.4,.8),(122,.45),(183.5,.2),(244,.12)))[:,None]*np.array([[.7,1]])*slow([(1,1,2)],.15)
    return m+far(norm(c),2.4,.65,3400)*2.8+norm(fl)*.9+hum*.22+wide(120,700)*.12+wide(700,3800,1)*.10
@place
def mountain():
    fall=wide(160,5200,1,.2)*.55+wide(60,260)*.35; fall=fall*np.array([[1.15,.6]]); brook=far(norm(drops(70)),.5,.2,5000)*1.4*np.array([[.5,1.1]])
    gust=slow([(2,1,0),(3,.8,1.7),(7,.25,.4)],.12); leaves=wide(1500,4800,2,.1)*gust**1.6*(.75+.25*wide(5,14,1,.2).clip(-2,2)/2)*.42; low=wide(90,420)*slow([(2,1,.3),(3,.8,2)],.3)*.3
    sky=sum(wide(f*.93,f*1.07,3,.3)*a for f,a in((610,1),(1040,.55),(2500,.12)))*slow([(1,1,.5),(3,.6,2)],.0)**1.4   # the wind says "ah": like a choir a long way up, and no note to clash with the music
    fr=np.zeros((N,2))
    for at,p_ in((5.2,-.5),(12.9,.4),(14.1,.55),(23.7,-.2)): q=T(.16); put(fr,np.sin(2*np.pi*np.cumsum(150-260*q)/SR)*np.exp(-q/.035)+band(rng.standard_normal(len(q)),900,3200)*np.exp(-q/.03)*.5,at,1,p_)
    return fall*.32+brook*1.2+leaves+low+far(sky,3.2,.75,2600)*.75+far(norm(fr),.8,.35,3000)*.9
@place
def outback():
    w=wide(140,900,2,.3)*slow([(1,1,.2),(3,.7,1),(5,.3,2)],.2)*.75+wide(2200,6500)*slow([(1,1,.2),(3,.7,1)],.0)**2*.12
    ci=np.zeros((N,2))
    for f,r,p,c in((5200,43,-.6,2),(4700,38,.5,3),(5700,47,.1,1)):
        x=hiss(f-260,f+260,3)*(.5+.5*np.sin(2*np.pi*round(r*D)/D*t))**2; a=(p+1)*np.pi/4; ci+=np.stack([x*np.cos(a),x*np.sin(a)],1)*slow([(c,1,p*3),(c+2,.5,p)],.05)**1.5
    co=np.zeros((N,2))
    for at,p in((4.6,-.5),(5.5,-.35),(15.8,.6),(16.5,.5),(17.7,.35),(24.2,-.1)):
        d=rng.uniform(.38,.6); x=chirp(d,[1150,1650,1550,1100],1,.35); x=np.tanh((x+.5*chirp(d,[2300,3300,3100,2200]))*2)*(.7+.3*np.sin(2*np.pi*70*T(d))); put(co,x,at,rng.uniform(.6,1),p)
    return w+ci*.55+far(norm(co),2.6,.85,1900)*1.6
@place
def beach():
    b=np.zeros((N,2))
    for at,p,g in((0,-.3,1),(6.7,.25,.85),(13.6,-.05,1.05),(20.9,.35,.9)):   # it gathers, falls, runs up the sand and draws back
        d=10.5; q=T(d); u=q/d; x=band(rng.standard_normal(len(q)),60,900)*np.exp(-((u-.32)/.13)**2)*1.5+band(rng.standard_normal(len(q)),500,3600)*(np.exp(-((u-.40)/.12)**2)+.42*np.exp(-((u-.62)/.17)**2)); y=band(rng.standard_normal(len(q)),1600,5200)*np.exp(-((u-.72)/.12)**2)*.22
        x=norm(x); put(b,x*.9,at,g,p); put(b,y,at,g*.7,-p)
    g=np.zeros((N,2))
    for at,p,k in((3.1,-.6,4),(11.9,.5,3),(18.6,.15,5),(25.4,-.4,2)):
        for i in range(k): d=.42 if i==0 else rng.uniform(.2,.27); f=rng.uniform(1120,1300); x=chirp(d,[f*.95,f*1.28,f*1.2,f*.92])+.5*chirp(d,[f*1.9,f*2.56,f*2.4,f*1.84])+.25*chirp(d,[f*2.9,f*3.8,f*3.6,f*2.8]); put(g,x*(.8+.2*np.sin(2*np.pi*31*T(d))),at+i*.34+(.12 if i else 0),rng.uniform(.6,1),p+i*.04)
    return b*1.6+wide(90,500)*.10+far(norm(g),2.2,.7,3200)*.55
@place
def harvest():
    gu=slow([(2,1,.6),(3,.9,2.2),(5,.35,0)],.1); wheat=wide(1100,3600,2,.1)*gu**1.5*.42+wide(500,1600)*gu*.18; low=wide(90,380)*.18
    sp=np.zeros((N,2))
    for _ in range(26):
        at=rng.uniform(0,D); p=rng.uniform(-.85,.85); f=rng.uniform(3300,4700); g=rng.uniform(.25,1)
        for i in range(rng.integers(1,5)): put(sp,chirp(rng.uniform(.05,.1),[f*1.15,f*rng.uniform(.8,1.3),f*.85]),at+i*rng.uniform(.13,.22),g,p)
    call=np.zeros((N,2))
    for at,f,p in((7.5,290,-.5),(8.9,250,-.5),(19.4,330,.6)):
        d=.75; q=T(d); fx=f*np.interp(q/d,[0,.25,.6,1],[.9,1.2,1.15,.85]); x=sum(np.sin(2*np.pi*k*np.cumsum(fx)/SR)/k for k in range(1,9)); put(call,band(x,450,1500)*np.sin(np.pi*q/d)**.6,at,1,p)
    return wheat+low+far(norm(sp),.9,.3,6000)*1.1+far(norm(call),2.8,.9,1300)*.7+far(voices(14),2.4,.9,1100)*.05
@place
def city():
    hum=wide(45,240)*.32+wide(200,1000)*.13; cars=np.zeros((N,2))
    for _ in range(17):
        d=rng.uniform(2.6,4.2); q=T(d)/d; x=band(rng.standard_normal(len(q)),140,rng.uniform(1000,1900))*np.sin(np.pi*q)**3; s=rng.choice([-1,1]); a=(np.clip(s*(q*2-1),-1,1)+1)*np.pi/4; put(cars,np.stack([x*np.cos(a),x*np.sin(a)],1),rng.uniform(0,D),rng.uniform(.4,1))
    tr=np.zeros((N,2)); d=8.5; q=T(d); e=np.exp(-((q-4.2)/1.9)**2); x=band(rng.standard_normal(len(q)),55,480)*e; put(tr,np.stack([x*np.linspace(1,.35,len(q)),x*np.linspace(.35,1,len(q))],1),9.0,2.6)
    for i in range(26):
        a=.6+i*.29
        for o in(0,.085): k=T(.09); put(tr,band(rng.standard_normal(len(k)),500,2400)*np.exp(-k/.012),9+a+o,1.5*np.exp(-((a-4.2)/1.9)**2)*(1 if o==0 else .75),-.6+i*.047)
    return hum+cars*.8+far(tr,1.8,.45,2600)*2.1
@place
def blossom():
    st=far(norm(drops(95,(1100,2900))),.5,.2,6000)*1.1+wide(500,3800,1)*.10; gu=slow([(2,1,0),(3,.7,1.2)],.12); w=wide(1500,6500,2,.1)*gu**1.6*.22+wide(100,420)*gu*.18
    ch=np.zeros((N,2)); f=[587,698,784,932,1047]
    for c in(2.4,9.8,16.2,23.5):
        for i in range(rng.integers(4,8)): k=T(.35); g0=f[rng.integers(5)]*rng.uniform(.99,1.01); put(ch,(np.sin(2*np.pi*g0*k)+.35*np.sin(2*np.pi*g0*2.76*k)*np.exp(-k/.02)+.2*band(rng.standard_normal(len(k)),700,3000)*np.exp(-k/.004))*np.exp(-k/.06),c+abs(rng.normal(0,1.0)),rng.uniform(.35,1),rng.uniform(.2,.6))
    m=np.zeros((N,2))
    for at,p,k in((6.3,-.6,5),(13.6,-.4,4),(20.4,.5,6)):   # kkak-kkak-kkak
        for i in range(k): d=.075; q=T(d); f0=rng.uniform(1500,1750); put(m,np.tanh((np.sin(2*np.pi*f0*q)+.8*band(rng.standard_normal(len(q)),1300,3800)*1.6)*1.6)*np.sin(np.pi*q/d)**.6,at+i*.125,rng.uniform(.7,1),p)
    return st+w+far(norm(ch),1.2,.35,4200)*1.7+far(norm(m),1.9,.65,3000)*.9
if __name__=='__main__':
    for k,fn in R.items():
        x=fn(); x=np.stack([band(x[:,c],40,13500,3) for c in(0,1)],1); r=np.sqrt((x**2).mean()); x=np.tanh(x/r*.075*1.15)/1.15   # one loudness for all, peaks rounded
        x=np.concatenate([x[-int(.2*SR):],x,x[:int(.4*SR)]])   # a margin of itself at both ends (sfx.js reads .2 s in)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','56k',f'{OUT}/rp-{k}.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print(k,round(np.abs(x).max(),2),os.path.getsize(f'{OUT}/rp-{k}.mp3'))
