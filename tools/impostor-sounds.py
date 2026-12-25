# Impostor's sounds, drawn from scratch: python3 tools/impostor-sounds.py [outdir]
# The owner, 25 Dec 2026: suspicious, "detective vibes", "hiding vibes". Plucked
# bass on tiptoe, finger snaps, a clock, a typewriter, low strings. No samples,
# nothing copied from any game, no licence to carry. Needs numpy, scipy, ffmpeg.
import numpy as np, sys, subprocess, wave, os
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR=44100; R=np.random.default_rng(7); OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),'..','assets','sfx')
T=lambda d: np.arange(int(round(d*SR)))/SR
def flt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
bp=lambda x,a,b,o=1: flt(x,'bandpass',[a,b],o)
lp=lambda x,f,o=2: flt(x,'lowpass',f,o)
hp=lambda x,f,o=2: flt(x,'highpass',f,o)
noise=lambda d: R.standard_normal(int(round(d*SR)))
NOTE={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def hz(n): return 440*2**((NOTE[n[:-1]]+12*(int(n[-1])+1)-69)/12)
def add(m,x,at,g=1.,loop=False):
    i=int(round(at*SR))
    if loop: np.add.at(m,(i+np.arange(len(x)))%len(m),g*x)
    else:
        n=min(len(x),len(m)-i)
        if n>0: m[i:i+n]+=g*x[:n]
def fade(x,a=.002,r=.03):
    x=x.copy(); n=max(1,int(a*SR)); k=max(1,int(r*SR)); x[:n]*=np.linspace(0,1,n); x[-k:]*=np.linspace(1,0,k); return x
def pluck(f,d=1.1,bright=2200,damp=.994,slide=0):
    """a plucked upright bass: a string (delay line), its body, and the finger, so a phone speaker hears it too"""
    N=SR/f; n0=int(N-.5); fr=N-.5-n0; x=np.zeros(len(T(d))); b=lp(R.standard_normal(n0+2),bright); x[:len(b)]=b/np.max(np.abs(b))
    a=np.zeros(n0+3); a[0]=1; a[n0]=-damp*.5*(1-fr); a[n0+1]=-damp*.5; a[n0+2]=-damp*.5*fr
    y=lfilter([1],a,x); t=T(d); y/=np.max(np.abs(y))+1e-9
    y=y*.75+.5*np.sin(2*np.pi*f*t)*np.exp(-t*4.2)+.22*np.sin(2*np.pi*2*f*t)*np.exp(-t*7)+.12*np.sin(2*np.pi*3*f*t)*np.exp(-t*9)
    k=bp(noise(.03),700,2600)*np.exp(-T(.03)*160); y[:len(k)]+=.5*k
    return fade(y*np.exp(-t*1.3))
def vibe(f,d=1.8,trem=5.2,hard=.5):
    t=T(d); y=np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+hard*.45*np.sin(2*np.pi*4*f*t)*np.exp(-t*9)+hard*.16*np.sin(2*np.pi*9.8*f*t)*np.exp(-t*26)
    return fade(y*(1-.28*(.5+.5*np.sin(2*np.pi*trem*t))),.003,.2)
def strings(fs,d,dark=900,trem=0,env=None):
    t=T(d); y=np.zeros(len(t))
    for f in fs:
        for c in (-.006,0,.005,.011):
            v=f*(1+c)*(1+.0035*np.sin(2*np.pi*5.3*t+R.uniform(0,6))); ph=np.cumsum(v)/SR+R.random(); y+=2*(ph%1)-1
    y=lp(y/len(fs)/4,dark)
    if trem: y*=.55+.45*np.abs(np.sin(np.pi*trem*t+.15*lp(noise(d),8)*20))
    return y*(np.ones(len(t)) if env is None else np.interp(t,*zip(*env)))
def snap(): t=T(.09); return fade((bp(noise(.09),1500,3400)*np.exp(-t*75)+.35*bp(noise(.09),700,1300)*np.exp(-t*90))*2.2)
def brush(d=.16): t=T(d); return fade(hp(noise(d),5200)*np.exp(-t*24)*np.minimum(t/.012,1))
def tick(hi): t=T(.07); f=2350 if hi else 1720; return fade((np.sin(2*np.pi*f*t)*np.exp(-t*110)+.5*np.sin(2*np.pi*f*2.71*t)*np.exp(-t*190)+.9*bp(noise(.07),1200,5200)*np.exp(-t*330)))
def thud(f0=150,f1=52,d=.5,k=9): t=T(d); return fade(np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*26))/SR)*np.exp(-t*k)+.6*lp(noise(d),620)*np.exp(-t*38))
def room(d,dark): t=T(d); h=lp(R.standard_normal(len(t))*np.exp(-t*6.9/d),dark); return h/np.sqrt(np.sum(h**2))
def wet(x,d=.9,amt=.25,dark=3800):
    y=fftconvolve(x,room(d,dark))[:len(x)]; return x+y*amt
def wetloop(x,d=1.1,amt=.25,dark=3200):
    h=np.zeros(len(x)); r=room(d,dark); h[:len(r)]=r; return x+amt*np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(h),len(x))
def save(name,x,peak=.9,rate='80k',ends=True):
    x=np.tanh(1.25*x/np.max(np.abs(x)))/np.tanh(1.25)*peak
    if ends: x=fade(x,.0005,.06)
    p=f'/tmp/{name}.wav'
    with wave.open(p,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a',rate,'-ac','1','-map_metadata','-1',f'{OUT}/{name}.mp3'],check=True)
    y=hp(x,300,3); n=int(.05*SR); q=20*np.log10(max(np.sqrt(np.mean(y[i:i+n]**2)) for i in range(0,max(1,len(y)-n),n//2)))
    print(f'{name:14s}{len(x)/SR:6.2f}s  loudest 50 ms above 300 Hz (what a phone plays): {q:.0f} dB')
def loopfile(name,x,peak): save(name,hp(np.concatenate([x[-int(1.2*SR):],x,x[:int(.3*SR)]]),70)[SR:],peak,'64k',ends=False)   # .2 s of itself in front, .3 s behind

# ── the bed: tiptoe. 96 beats a minute, eight bars, exactly 20 s ──
B=.625; m=np.zeros(int(round(32*B*SR))); sw=.66
line=[(0,'A2',1),(2,'C3',.8),(3,'B2',.8),(4,'A2',.95),(7,'G#2',.7),(7+sw,'A2',.6),(8,'A2',1),(10,'D3',.8),(11,'D#3',.85),(12,'E3',1),
      (16,'F3',1),(17+sw,'E3',.7),(20,'D3',.95),(21,'C3',.75),(23,'B2',.8),(24,'A#2',1),(26,'A2',.85),(28,'E2',1),(30+sw,'G#2',.7)]
for b,n,g in line: add(m,pluck(hz(n),1.2),b*B,g*.8,True)
for b in range(32):
    if b%4 in(1,3): add(m,snap(),b*B,.20 if b%4==1 else .26,True)
    add(m,brush(),b*B,.05,True)
    if b%2: add(m,brush(.1),(b+sw)*B,.07,True)
for b,ns,g in [(13+sw,('G#4','C5','D#5'),.10),(29,('A4','C5','F5'),.09),(29+sw,('G#4','B4','E5'),.10)]:
    for n in ns: add(m,vibe(hz(n),2.0),b*B,g,True)
for i,n in enumerate(['E4','F4','E4','D#4']): add(m,pluck(hz(n),.5,3200,.985),(14+i*.5)*B,.22,True)   # someone creeping past
loopfile('imp-bed',wetloop(m),.62)
# ── the vote: a clock and a held breath, exactly 12 s ──
m=np.zeros(int(12*SR))
for i in range(24): add(m,tick(i%2==0),i*.5,.42 if i%2==0 else .3,True)
for at,ns in [(0,('A2','E3','A#3')),(6,('A2','F3','G#3'))]:
    add(m,strings([hz(n) for n in ns],7.5,1000,9,[(0,0),(2.6,1),(4.8,.9),(7.5,0)]),at,.85,True)
for at,n in [(0,'A2'),(3,'A#2'),(6,'A2'),(9,'G#2'),(11.5,'E3')]: add(m,pluck(hz(n),1.4),at,.55,True)
loopfile('imp-bed-vote',wetloop(m,1.4,.3),.62)
# ── one at a time ──
def new(d): return np.zeros(len(T(d)))
m=new(1.0); w=T(.5); add(m,bp(noise(.5),500,3200)*np.interp(w,[0,.32,.5],[0,1,0])**2,.14,.5); add(m,thud(210,90,.3,16),.62,.8); add(m,snap(),.62,.5); save('imp-deal',wet(m,.5,.2),.85)
m=new(.45); w=T(.24); add(m,bp(noise(.24),900,5200)*np.interp(w,[0,.18,.24],[0,1,.1])**2,.0,.5); add(m,snap(),.24,1.1); add(m,thud(260,140,.14,30),.24,.5); save('imp-flip',wet(m,.35,.15),.85)
m=new(1.5)
for i,n in enumerate(['E4','A4','C#5','E5']): add(m,vibe(hz(n),1.4,4.5,.8),i*.075,.5-.05*i)
save('imp-word',wet(m,1.1,.25,6000),.8)
# your card is the wolf: two low steps down and a crooked chord
m=new(1.7); add(m,pluck(hz('A2'),.5),0,.9); add(m,pluck(hz('G#2'),.5),.2,.95)
add(m,strings([hz(n) for n in('G2','C#3','F#3','G3')],1.25,1500,0,[(0,0),(.03,1),(.25,.7),(1.25,0)]),.42,1.9); add(m,thud(140,55,.6,7),.42,.9); add(m,vibe(hz('C#5'),1.1),.46,.16); save('imp-sting',wet(m,1.1,.3),.9)
# a name is said: "hm?" on two plucked notes, the second bent up
m=new(.95); add(m,pluck(hz('D3'),.35,2600),0,.8); y=pluck(hz('G#3'),.7,2800); n=np.arange(len(y)); y=np.interp(n*1.0+np.cumsum(.06*np.clip(n/SR/.35,0,1)),n,y); add(m,y,.17,.95); add(m,vibe(hz('G#4'),.6),.17,.12); save('imp-sus',wet(m,.7,.25),.85)
# the debate opens: a walk up to a question, a snap
m=new(1.25)
for i,(n,g) in enumerate([('A2',.9),('C3',.9),('D#3',1)]): add(m,pluck(hz(n),.9),i*.17,g)
add(m,snap(),.52,.6)
for n in('A4','C5','D#5'): add(m,vibe(hz(n),.8),.52,.16)
save('imp-debate',wet(m,.8,.25),.85)
# the held breath before a name
d=2.0; m=strings([hz('A2'),hz('A#2'),hz('E3')],d,1700,13,[(0,0),(1.5,1),(1.85,1.1),(2,0)])*1.6; t=T(d); f=np.interp(t,[0,2],[220,740]); m+=.28*np.sin(2*np.pi*np.cumsum(f)/SR)*np.interp(t,[0,1.7,2],[0,1,0])**2*(.6+.4*np.sin(2*np.pi*13*t)); save('imp-hush',wet(m,.9,.2),.8)
# the unmasking
m=new(2.2); add(m,thud(190,46,1.3,4.6),0,.8); add(m,bp(noise(.3),260,1500)*np.exp(-T(.3)*17),0,1.5); add(m,strings([hz(n) for n in('A2','D#3','G#3','C4','G4')],1.9,2600,0,[(0,0),(.012,1),(.35,.65),(1.9,0)]),0,4.2); add(m,hp(noise(1.2),3800)*np.exp(-T(1.2)*5),0,.10); add(m,snap(),0,.8); save('imp-unmask',wet(m,1.6,.35),.95)
m=new(.6); add(m,thud(170,70,.24,17),0,.8); add(m,bp(noise(.09),280,1000)*np.exp(-T(.09)*48),0,2.6); add(m,thud(150,62,.26,17),.2,.6); add(m,bp(noise(.09),260,850)*np.exp(-T(.09)*48),.2,1.9); save('imp-heart',m,.9)
# a clue is typed into the case file: three keys and the bell
m=new(.95)
for i,g in enumerate((.8,.65,1)):
    k=T(.05); add(m,bp(noise(.05),1400,5200)*np.exp(-k*150)+.5*np.sin(2*np.pi*(420+40*i)*k)*np.exp(-k*120),i*.075,g)
b=T(.7); add(m,(np.sin(2*np.pi*2093*b)+.4*np.sin(2*np.pi*5650*b)*np.exp(-b*9))*np.exp(-b*7),.27,.30); save('imp-clue',wet(m,.4,.12),.8)
m=new(.42); add(m,thud(240,85,.3,18),0,1); add(m,bp(noise(.08),500,2400)*np.exp(-T(.08)*70),0,1.2); save('imp-vote',wet(m,.35,.18),.9)   # a stamp on the case
m=new(.34); add(m,tick(True),0,.8); add(m,tick(False),.085,1); add(m,vibe(hz('A5'),.25,0,.2),.085,.18); save('imp-ready',m,.7)   # a pocket watch snapped shut
# gone: a sly run down on tiptoe, a last wink
m=new(1.75)
for i,n in enumerate(['E4','D#4','D4','C4','B3','A#3','A3']): add(m,pluck(hz(n),.32,3000,.988),i*.115,.7+.03*i)
add(m,pluck(hz('A2'),.8),1.02,1); add(m,snap(),1.24,.5)
for n in('G#4','C5'): add(m,vibe(hz(n),.6),1.24,.13)
save('imp-away',wet(m,.8,.22),.85)
# case closed: the same crooked chord, put right
m=new(1.8)
for i,n in enumerate(['A2','C#3','E3']): add(m,pluck(hz(n),.8),i*.11,.85)
add(m,strings([hz(n) for n in('A3','C#4','E4','A4')],1.2,2400,0,[(0,0),(.03,1),(.4,.75),(1.2,0)]),.34,1.2); add(m,thud(170,70,.5,8),.34,.8)
for i,n in enumerate(['A4','C#5','E5','A5']): add(m,vibe(hz(n),1.3,4.5,.8),.34+i*.05,.24)
save('imp-caught',wet(m,1.1,.28,5000),.9)
