# sing-sounds.py: the seven notes Maggie sings (sing-core.js), drawn by code: nothing sampled, no credit, no key. The tone is an Australian magpie's: a flute with two voices that slides up into each note and
# warbles there before it rests. C major pentatonic only, so any two notes together are friendly.
#   sing-1 … sing-7      G5 A5 C6 D6 E6 G6 A6            python3 tools/sing-sounds.py [out dir]     needs numpy and ffmpeg
import os,subprocess,sys; import numpy as np
SR=44100; OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx'); rng=np.random.default_rng(3012)
P=[783.99,880.,1046.5,1174.66,1318.5,1568.,1760.]
def band(x,lo,hi): F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4),len(x))
def note(f,s=.62):
    t=np.arange(int(s*SR))/SR; up=1-.21*np.exp(-t/.020); w=np.exp(-((t-.10)/.055)**2); warble=1+.028*w*np.sin(2*np.pi*31*t); vib=1+.006*np.sin(2*np.pi*6.2*t)*np.clip((t-.16)/.12,0,1)
    p=2*np.pi*np.cumsum(f*up*warble*vib)/SR; low=2*np.pi*np.cumsum(f*.5*(1-.10*np.exp(-t/.03)))/SR      # the second voice, an octave below, softer
    e=np.clip(t/.014,0,1)**.8*(.30+.70*np.exp(-t/.16))*np.clip((s-t)/.20,0,1)**1.3; y=np.sin(p)+.20*np.sin(2*p)+.05*np.sin(3*p)+.30*np.sin(low)*np.exp(-t/.22)+.12*w*np.sin(p*1.0+2.1*np.sin(2*np.pi*31*t)); return (y+.05*band(rng.standard_normal(len(t)),900,2600))*e
def room(x,wet=.24): n=int(.30*SR); r=band(rng.standard_normal(n),350,3200)*np.exp(-np.arange(n)/(.08*SR)); r/=np.sqrt((r**2).sum()); x=np.pad(x,(0,int(.16*SR))); return x+wet*np.convolve(x,r)[:len(x)]
for i,f in enumerate(P):
    x=room(note(f)); n=len(x); x=x*np.clip((n-np.arange(n))/(.05*SR),0,1); x=x/np.abs(x).max()*(.5 if i<5 else .42); k=f'sing-{i+1}'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','48k',f'{OUT}/{k}.mp3'],input=(x*32767).astype('<i2').tobytes(),check=True)
    F=np.abs(np.fft.rfft(x[int(.2*SR):int(.5*SR)]*np.hanning(int(.5*SR)-int(.2*SR))))**2; q=np.fft.rfftfreq(int(.5*SR)-int(.2*SR),1/SR); print(k,round(n/SR,2),'s',os.path.getsize(f'{OUT}/{k}.mp3'),'B  rests at',round(q[F.argmax()],1),'wanted',f)
