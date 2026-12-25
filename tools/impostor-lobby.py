# Impostor's lobby music, drawn from scratch: python3 tools/impostor-lobby.py [outdir]
# Same instruments as tools/impostor-sounds.py (plucked bass, low strings, a
# glassy bell), nothing sampled, nothing copied, no licence to carry.
# Needs numpy and ffmpeg.
import numpy as np, sys, subprocess, wave, os
SR=44100; R=np.random.default_rng(11); OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(__file__),'..','assets','sfx')
T=lambda d: np.arange(int(round(d*SR)))/SR
def eq(x,shape):
    """a filter as a curve over the spectrum, with room behind so nothing wraps"""
    n=len(x)+SR//2; f=np.fft.rfftfreq(n,1/SR); return np.fft.irfft(np.fft.rfft(x,n)*shape(np.maximum(f,1e-3)),n)[:len(x)]
lp=lambda x,c: eq(x,lambda f: 1/np.sqrt(1+(f/c)**4))
hp=lambda x,c: eq(x,lambda f: 1/np.sqrt(1+(c/f)**4))
bp=lambda x,a,b: eq(x,lambda f: 1/np.sqrt((1+(a/f)**2)*(1+(f/b)**2)))
NOTE={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def hz(n): return 440*2**((NOTE[n[:-1]]+12*(int(n[-1])+1)-69)/12)
def add(m,x,at,g=1.):
    i=int(round(at*SR)); np.add.at(m,(i+np.arange(len(x)))%len(m),g*x)   # what runs over the end comes in at the start
def fade(x,a=.002,r=.03):
    x=x.copy(); n=max(1,int(a*SR)); k=max(1,int(r*SR)); x[:n]*=np.linspace(0,1,n); x[-k:]*=np.linspace(1,0,k); return x
def pluck(f,d=1.1,bright=2200,damp=.994):
    N=SR/f; n0=int(N-.5); fr=N-.5-n0; b=lp(R.standard_normal(n0+2),bright); b=b/np.max(np.abs(b)); t=T(d); n=len(t); y=np.zeros(n+n0+3); o=n0+2; y[o:o+min(len(b),n)]=b[:n]
    p,q,r=damp*.5*(1-fr),damp*.5,damp*.5*fr; L=y.tolist()
    for i in range(o,o+n): L[i]+=p*L[i-n0]+q*L[i-n0-1]+r*L[i-n0-2]
    y=np.array(L[o:o+n]); y/=np.max(np.abs(y))+1e-9
    y=y*.75+.5*np.sin(2*np.pi*f*t)*np.exp(-t*4.2)+.22*np.sin(2*np.pi*2*f*t)*np.exp(-t*7)+.12*np.sin(2*np.pi*3*f*t)*np.exp(-t*9)
    k=T(.03); k=bp(R.standard_normal(len(k)),700,2600)*np.exp(-k*160); y[:len(k)]+=.4*k
    return fade(y*np.exp(-t*1.3))
def vibe(f,d=1.8,trem=5.2,hard=.5):
    t=T(d); y=np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+hard*.45*np.sin(2*np.pi*4*f*t)*np.exp(-t*9)+hard*.16*np.sin(2*np.pi*9.8*f*t)*np.exp(-t*26)
    return fade(y*(1-.28*(.5+.5*np.sin(2*np.pi*trem*t))),.003,.2)
def strings(fs,d,dark,env):
    t=T(d); y=np.zeros(len(t))
    for f in fs:
        for c in (-.006,0,.005,.011):
            v=f*(1+c)*(1+.0035*np.sin(2*np.pi*5.3*t+R.uniform(0,6))); y+=2*((np.cumsum(v)/SR+R.random())%1)-1
    return lp(y/len(fs)/4,dark)*np.interp(t,*zip(*env))
def brush(d=.16): t=T(d); return fade(hp(R.standard_normal(len(t)),5200)*np.exp(-t*24)*np.minimum(t/.012,1))
def wetloop(x,d,amt,dark=3200):
    t=T(d); r=lp(R.standard_normal(len(t))*np.exp(-t*6.9/d),dark); r/=np.sqrt(np.sum(r**2)); return x+amt*np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(r,len(x)),len(x))
def loopfile(name,x,peak):
    """.2 s of itself in front and .3 s behind, so where a browser starts reading makes no gap"""
    n=len(x); y=np.tile(x,3); y=hp(y,70)[n-int(.2*SR):2*n+int(.3*SR)]; y=np.tanh(1.25*y/np.max(np.abs(y)))/np.tanh(1.25)*peak
    p=f'/tmp/{name}.wav'
    with wave.open(p,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a','64k','-ac','1','-map_metadata','-1',f'{OUT}/{name}.mp3'],check=True); print(name,len(x)/SR,'s loop')

# ── the lobby, the first page and the results: the same street before anyone
# has moved. 90 beats a minute, 24 bars, exactly 64 s, so it can stand under a
# long wait: four slow chords, a bass that takes two steps and stops, and a
# lonely bell-like line that is never twice the same. No clock, no snaps. ──
B=2/3; sw=.66; m=np.zeros(int(round(96*B*SR)))
CH=[('A2',('A3','C4','E4')),('F2',('A3','C4','F4')),('D3',('A3','D4','F4')),('E2',('G#3','B3','E4')),
    ('A2',('A3','C4','E4')),('F2',('G3','A3','C4')),('B2',('A3','D4','F4')),('E2',('G#3','B3','D4'))]          # three bars each
for k,(b0,ns) in enumerate(CH):
    five=2**(6/12) if b0=='B2' else 1.5   # over B the fifth is F, as in its chord
    at=k*12*B; d=12*B+2.4; add(m,strings([hz(n) for n in ns],d,1150,[(0,0),(1.9,.8),(d-3.2,1),(d,0)]),at,.62)
    add(m,pluck(hz(b0),1.6),at,.85); add(m,pluck(hz(b0)*five,1.2),at+3*B,.42); add(m,pluck(hz(b0),1.4),at+4*B,.6)
    add(m,pluck(hz(b0),1.2),at+(8+sw)*B,.45); add(m,pluck(hz(b0)*(2**(-1/12) if k%2 else five),1.2),at+9*B,.5)
    for b in range(12):
        if b%2: add(m,brush(.2),at+b*B,.05)
TUNE=[(2,'E5',1),(3,'D#5',.7),(4,'E5',.9),(7,'C5',.8), (14,'A4',.9),(16,'C5',.8),(16+sw,'B4',.6),(17,'A4',.8), (26,'F5',.9),(28,'E5',.8),(29,'D5',.8),(31,'A4',.7), (38,'G#4',.9),(40,'B4',.8),(42,'E5',.9),
      (51,'C5',.8),(51+sw,'E5',.7),(52,'A5',.8),(55,'G#5',.6), (62,'G5',.7),(64,'E5',.8),(65,'C5',.7), (75,'D5',.8),(76,'F5',.8),(77,'E5',.7),(79,'B4',.7), (86,'G#4',.8),(88,'D5',.8),(89,'C5',.7),(90,'B4',.9)]
for b,n,g in TUNE: add(m,vibe(hz(n),2.6,4.2,.35),b*B,.34*g)
for b,n in [(22,'E4'),(22.5,'F4'),(23,'E4'),(46,'B4'),(46.5,'C5'),(47,'B4'),(70,'E4'),(70.5,'D#4'),(71,'E4'),(94,'G#4'),(94.5,'A4'),(95,'G#4')]: add(m,pluck(hz(n),.5,2800,.985),b*B,.20)   # someone creeping past, far off
loopfile('imp-bed-lobby',wetloop(m,1.8,.34),.62)
