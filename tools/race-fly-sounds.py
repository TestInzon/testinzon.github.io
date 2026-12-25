# race-fly-sounds.py — the sounds of the race tracks' film (race-fly.js). The owner, 25
# Dec 2026: "with sounds as well in the preview". Drawn by code, nothing sampled, no credit.
#   fly-pass-1, -2, -3   a pack of karts rushes past the lens; the loudest moment is
#                        exactly PEAK (1.0 s) into each file, so a cut can be timed to it
#   fly-ride-1, -2       riding along beside them: engines and wind, 5 s, soft at both ends
#   fly-sweep            the camera sweeps up over the map: air, no hit
#   python3 tools/race-fly-sounds.py [out dir]     needs numpy and ffmpeg
import numpy as np, subprocess, sys, os
SR=32000; PEAK=1.0; rng=np.random.default_rng(1226)
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx')
def band(x,lo=None,hi=None,k=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones(len(f))
    if lo: g/=np.sqrt(1+(lo/np.maximum(f,1e-3))**(2*k))
    if hi: g/=np.sqrt(1+(f/hi)**(2*k))
    return np.fft.irfft(X*g,len(x))
def motor(f):                       # f: the pitch at every moment; a small, friendly engine
    p=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(p*k+k*k*.7)*a for k,a in ((.5,.55),(1,1),(1.5,.35),(2,.6),(3,.36),(4,.22),(5,.13),(6,.08)))
    return np.tanh(x*.8)
def one(t,at,near,v,f0,seed):       # one kart going by: Doppler, nearness and the side it is on
    d=(t-at)*v; r=np.sqrt(d*d+near*near); f=f0/(1+v*2.1*d/r/343*1.0)      # a little more bend than nature gives: cartoon karts
    g=(near/r)**1.35; n=band(np.random.default_rng(seed).standard_normal(len(t)),500,4200); n/=n.std()
    x=motor(f)*g*.5+n*g**1.6*.42; pan=np.clip(d/(r+1e-6),-1,1)*.8; a=(pan+1)*np.pi/4
    return np.stack([x*np.cos(a),x*np.sin(a)],1)
def save(name,x,peak=.8,rate=96):
    x=x/np.abs(x).max()*peak; raw=(x*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a',f'{rate}k',os.path.join(OUT,name+'.mp3')],input=raw,check=True)
def ends(x,a,b):
    n=len(x); w=np.ones(n); A=int(a*SR); B=int(b*SR); w[:A]=np.sin(np.linspace(0,np.pi/2,A))**2; w[-B:]=np.cos(np.linspace(0,np.pi/2,B))**2; return x*w[:,None]
for k in range(3):
    t=np.arange(int(2.6*SR))/SR; x=one(t,PEAK,2.6,17,118+k*13,k*7+1)
    for j,(d,near,f) in enumerate([(.17,4.4,150),(.42+.05*k,3.6,102),(.66,5.4,168),(.95,4.6,126)]): x+=one(t,PEAK+d,near,17,f+k*6,k*7+j+2)*.62
    save(f'fly-pass-{k+1}',ends(x,.12,.5))
for k in range(2):
    t=np.arange(int(5.0*SR))/SR; x=np.zeros((len(t),2))
    for j,(f,pan,g) in enumerate([(104,0,1),(131,-.6,.5),(157,.6,.42)]):
        w=f*(1+.05*np.sin(2*np.pi*(.21+.05*j)*t+j*2+k)+.025*np.sin(2*np.pi*.9*t+j)); a=(pan+1)*np.pi/4; x+=np.stack([np.cos(a),np.sin(a)])[None,:].reshape(1,2)*(motor(w)*g)[:,None]
    n=band(rng.standard_normal(len(t)),300,2400); n/=n.std(); x=x*.5+(n*(.22+.08*np.sin(2*np.pi*.33*t+k)))[:,None]
    save(f'fly-ride-{k+1}',ends(np.stack([band(x[:,c],70,3000) for c in (0,1)],1),.35,.7),.6)
t=np.arange(int(2.4*SR))/SR; e=np.exp(-((t-.75)/.42)**2); y=np.zeros((len(t),2))
for c in range(2):
    n=rng.standard_normal(len(t)); lo=band(n,180,700); hi=band(n,700,3200); y[:,c]=(lo/lo.std()*.8*(1-e*.4)+hi/hi.std()*e)*e**.7
save('fly-sweep',ends(y,.2,.6),.6)
