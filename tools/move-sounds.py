# move-sounds.py: what one hears of a body in the village that jumps, leaps, climbs and slides (square-move.js), drawn by code: nothing sampled, no credit, no key.
# Warm, round and short, for one hears them all day long. Three jumps in a row rise along C major: C E, E G, G C and a little light on top; never a sad note.
#   mv-jump-1..3  mv-leap  mv-kick  mv-bounce  mv-skid  mv-slide  mv-climb-1..2
#   python3 tools/move-sounds.py [out dir]     needs numpy and ffmpeg
import os,subprocess,sys; import numpy as np
SR=44100; OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx'); rng=np.random.default_rng(2912)
C5,E5,G5,C6,E6,G6=523.25,659.26,783.99,1046.5,1318.5,1568.
def T(s): return np.arange(int(s*SR))/SR
def band(x,lo,hi): # soft edges, so nothing rings
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4),len(x))
def glide(f0,f1,s,over): # a round tone that slides up, a wooden tap at its beginning
    t=T(s); k=1-np.exp(-t/over); f=f0*(f1/f0)**k; p=2*np.pi*np.cumsum(f)/SR; e=np.clip(t/.004,0,1)*np.exp(-t/(s*.30)); return (np.sin(p)+.20*np.sin(2*p)*np.exp(-t/.05)+.06*np.sin(3*p)*np.exp(-t/.03))*e
def air(s,lo,hi,up,down): t=T(s); return band(rng.standard_normal(len(t)),lo,hi)*np.clip(t/up,0,1)*np.exp(-np.maximum(0,t-up)/down)*3
def lay(n,*L):
    x=np.zeros(int(n*SR))
    for at,a,y in L: i=int(at*SR); y=y[:len(x)-i]; x[i:i+len(y)]+=a*y
    return x
S={
 'mv-jump-1':lay(.26,(0,1,glide(C5,E5,.24,.045)),(0,.16,air(.2,500,2600,.02,.05))),
 'mv-jump-2':lay(.28,(0,1,glide(E5,G5,.26,.045)),(0,.18,air(.2,600,3000,.02,.05))),
 'mv-jump-3':lay(.62,(0,1,glide(G5,C6,.32,.05)),(.09,.30,glide(E6,E6,.36,.05)),(.16,.24,glide(G6,G6,.42,.05)),(0,.22,air(.34,700,3600,.05,.09))),
 'mv-leap':lay(.42,(0,.42,glide(G5,C6,.20,.06)),(0,1,air(.42,420,2600,.06,.10))),
 'mv-kick':lay(.28,(0,1,glide(E5,C6,.24,.05)),(0,.7,air(.06,180,900,.002,.018))),
 'mv-bounce':lay(.46,(0,1,glide(C5/2,C6,.44,.12)),(0,.20,air(.3,300,1500,.04,.08))),
 'mv-skid':lay(.34,(0,1,air(.34,700,3200,.03,.09))),
 'mv-slide':lay(.60,(0,1,air(.60,380,1900,.10,.18))),
 'mv-climb-1':lay(.12,(0,1,air(.12,220,1300,.004,.022)),(0,.16,glide(C5,C5,.1,.02))),
 'mv-climb-2':lay(.12,(0,1,air(.12,260,1600,.004,.020)),(0,.16,glide(E5,E5,.1,.02)))}
for k,x in S.items():
    n=len(x); x=x*np.clip((n-np.arange(n))/(.02*SR),0,1); x=x/np.abs(x).max()*.52
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k',f'{OUT}/{k}.mp3'],input=(x*32767).astype('<i2').tobytes(),check=True); print(k,round(n/SR,2),'s',os.path.getsize(f'{OUT}/{k}.mp3'))
