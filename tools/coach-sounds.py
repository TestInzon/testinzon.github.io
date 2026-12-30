# coach-sounds.py: what one hears of the coach on the village's grass (coach3d.js), drawn by code: nothing sampled, no voice, no credit, no key.
# The whistle is a pea whistle an octave and more below a real one, soft at its edges: cheerful from near, never shrill. All of it is C major pentatonic.
#   coach-whistle  coach-pip-1..2  coach-laugh  coach-song
#   python3 tools/coach-sounds.py [out dir]     needs numpy and ffmpeg
import os,subprocess,sys; import numpy as np
SR=44100; OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx'); rng=np.random.default_rng(3012)
A4,C5,D5,E5,G5,A5,C6,D6,E6,G6,A6=440.,523.25,587.33,659.26,783.99,880.,1046.5,1174.66,1318.5,1568.,1760.
def T(s): return np.arange(int(s*SR))/SR
def band(x,lo,hi): # soft edges, so nothing rings
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4),len(x))
def shape(t,s,up,down): return np.clip(t/up,0,1)**.8*np.clip((s-t)/down,0,1)
def tweet(f0,f1,s,pea=26.,deep=.42): # breath, a tone that slides up a little, and the pea that flutters in it
    t=T(s); f=f0+(f1-f0)*np.clip(t/(s*.55),0,1)**.7; w=.5+.5*np.sin(2*np.pi*pea*t+1.2*np.sin(2*np.pi*3.1*t)); f=f*(1+.012*(w-.5)); p=2*np.pi*np.cumsum(f)/SR
    y=(np.sin(p)+.10*np.sin(2*p)+.05*np.sin(3*p))*(1-deep*w); n=band(rng.standard_normal(len(t)),f0*.8,f0*1.5)*1.1*(1-.5*w); return (y+.16*n)*shape(t,s,.018,.06)
def flute(notes,s): # one line, note into note: [start, pitch]
    t=T(s); f=np.zeros(len(t)); f[:]=notes[0][1]
    for at,h in notes: f[t>=at]=h
    k=int(.022*SR); f=np.convolve(np.pad(f,(k//2,k),'edge'),np.ones(k)/k,'same')[k//2:k//2+len(t)]; v=1+.007*np.sin(2*np.pi*5.6*t)*np.clip(t/.3,0,1); p=2*np.pi*np.cumsum(f*v)/SR; e=np.ones(len(t))*.55
    for at,h in notes: e=np.maximum(e,np.where(t>=at,np.exp(-(t-at)/.26),0))
    return (np.sin(p)+.22*np.sin(2*p)+.05*np.sin(3*p)+.05*band(rng.standard_normal(len(t)),900,2600))*e*shape(t,s,.03,.18)
def hoo(f,s): # one short round sound out of a long neck
    t=T(s); g=f*(1+.10*np.sin(np.pi*np.clip(t/s,0,1))); p=2*np.pi*np.cumsum(g)/SR; return (np.sin(p)+.34*np.sin(2*p)+.10*np.sin(3*p))*np.sin(np.pi*np.clip(t/s,0,1))**.7*np.exp(-t/(s*1.4))
def lay(n,*L):
    x=np.zeros(int(n*SR))
    for at,a,y in L: i=int(at*SR); y=y[:len(x)-i]; x[i:i+len(y)]+=a*y
    return x
def room(x,wet=.16): # a little open air behind it
    n=int(.28*SR); r=band(rng.standard_normal(n),350,3200)*np.exp(-np.arange(n)/(.07*SR)); r/=np.sqrt((r**2).sum()); y=np.convolve(x,r)[:len(x)]; return x+wet*y
S={
 'coach-whistle':room(lay(.98,(0,.85,tweet(G5*1.9,G6,.13)),(.18,.85,tweet(G5*1.9,G6,.13)),(.36,1,tweet(G6*.94,A6,.46)))),
 'coach-pip-1':room(lay(.30,(0,1,tweet(C6*1.2,E6,.12,deep=.25)))),
 'coach-pip-2':room(lay(.36,(0,.8,tweet(E6*.95,E6,.08,deep=.25)),(.11,1,tweet(G6*.95,G6,.11,deep=.25)))),
 'coach-laugh':room(lay(1.55,*[(at,a,hoo(f,.105)) for at,a,f in [(0,.7,G5*.5),(.13,.85,A5*.5),(.26,1,C5),(.39,1,D5),(.52,.95,C5),(.65,.9,D5),(.78,.8,C5),(.91,.7,A4),(1.05,.6,G5*.5)]]),.12),
 'coach-song':room(flute([(0,G5),(.16,A5),(.32,C6),(.62,E6),(.78,D6),(.94,C6),(1.24,D6),(1.40,E6),(1.56,G6),(1.98,E6),(2.14,C6)],2.9),.26)}
for k,x in S.items():
    n=len(x); x=x*np.clip((n-np.arange(n))/(.03*SR),0,1); x=x/np.abs(x).max()*.5
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','48k',f'{OUT}/{k}.mp3'],input=(x*32767).astype('<i2').tobytes(),check=True)
    F=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(n,1/SR); print(k,round(n/SR,2),'s',os.path.getsize(f'{OUT}/{k}.mp3'),'B','above 4 kHz',round(100*F[f>4000].sum()/F.sum(),2),'%','rms',round(float(np.sqrt((x**2).mean())),3))
