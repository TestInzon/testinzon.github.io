# The instruments of the games' own music, drawn from numbers: a plucked bass,
# a glassy bell, low strings, brushes, a finger snap, a soft drum. Nothing
# sampled, nothing copied, no licence to carry. Needs numpy and ffmpeg.
# Used by tools/impostor-lobby.py and tools/game-music.py.
import numpy as np, sys, subprocess, wave, os
SR=44100; R=np.random.default_rng(11)
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx')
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
def loopfile(name,x,peak,drive=1.25):
    """.2 s of itself in front and .3 s behind, so where a browser starts reading makes no gap"""
    n=len(x); y=np.tile(x,3); y=hp(y,70)[n-int(.2*SR):2*n+int(.3*SR)]; y=np.tanh(drive*y/np.max(np.abs(y)))/np.tanh(drive)*peak
    p=f'/tmp/{name}.wav'
    with wave.open(p,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a','64k','-ac','1','-map_metadata','-1',f'{OUT}/{name}.mp3'],check=True); print(name,len(x)/SR,'s loop')
# the drums of the race and the stamp desk
def snap(): t=T(.09); return fade(bp(R.standard_normal(len(t)),1500,3400)*np.exp(-t*75)+.35*bp(R.standard_normal(len(t)),700,1300)*np.exp(-t*90))
def kick(f0=128,f1=54,d=.28,k=15,tap=.18): t=T(d); return fade(np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*34))/SR)*np.exp(-t*k)+tap*lp(R.standard_normal(len(t)),900)*np.exp(-t*60))
def reseed(n):
    global R; R=np.random.default_rng(n)
