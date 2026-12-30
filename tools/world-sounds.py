# world-sounds.py: the sounds of the world's places, drawn by code like the race maps' (race-places.py): nothing sampled, no credit, no key.
#   w-brook   the river through the village: water over stones, close by. No animal, nobody's voice
#   w-rain    a soft shower on leaves and grass, small round drops close by; never thunder
#   w-wade-1..3   a step through shallow water
#   w-wave    one wave that runs up the sand of the beach road, rests, and draws back with a long hiss (beach.js: up in 2.1 s, a rest of .35, back in 3)
#   python3 tools/world-sounds.py [out dir]     needs numpy and ffmpeg
import importlib.util, os, subprocess, sys
import numpy as np
here=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] not in ('wade','bell','rain','wave') else os.path.join(here,'..','assets','sfx'); ARGS=sys.argv[1:]; sys.argv=sys.argv[:1]
src=open(os.path.join(here,'race-places.py')).read().split("if __name__=='__main__'")[0].replace('D=28','D=20').replace('default_rng(1225)','default_rng(2212)'); G={'__file__':os.path.join(here,'race-places.py'),'__name__':'kit'}; exec(compile(src,'race-places.py','exec'),G); globals().update({k:v for k,v in G.items() if not k.startswith('__')})
def brook():
    a=far(norm(drops(95,(480,1700))),.35,.18,5200); b=far(norm(drops(38,(240,620))),.4,.2,2600); rush=wide(420,2700,1,.3)*slow([(2,1,0),(5,.5,1.1),(9,.25,.6)],.55)
    return a*1.25*np.array([[.8,1.05]])+b*.95*np.array([[1.05,.8]])+rush*.22+wide(110,380,1,.3)*.16
def rain():
    far_=wide(700,5200,1,.35)*slow([(2,1,.4),(5,.6,1.7),(11,.3,.2)],.80); near=norm(drops(120,(1500,4200),b=None)); few=far(norm(drops(16,(700,1500))),.25,.2,3600)
    x=far_*.20+far(near,.2,.25,3000)*.8+few*.62+wide(180,620,1,.3)*.13; return np.stack([band(x[:,c],None,3400,1) for c in (0,1)],1) # soft, as one hears it from under a brim
def wade(i): # the leg pushes the water aside, and a few drops fall back
    r=np.random.default_rng(40+i); n=int(.42*SR); t=np.arange(n)/SR; z=r.standard_normal((n,2)); x=np.zeros((n,2))
    for c in (0,1): x[:,c]=band(z[:,c],380,2600+300*i,2)*np.interp(t,[0,.03,.09,.20,.42],[0,.8,1,.28,0])*(1+.35*np.sin(2*np.pi*(13+2*i)*t+c)); x[:,c]/=np.abs(x[:,c]).max()
    for _ in range(5+i):
        a=.08+.24*r.random(); f=520+900*r.random(); k=(t>a); u=t-a; p=.5+.4*(r.random()-.5); y=np.where(k,np.sin(2*np.pi*(f*u+f*5*u*u))*np.exp(-u*np.where(k,58,0))*np.clip(u*900,0,1),0)*.30; x[:,0]+=y*(1-p)*2; x[:,1]+=y*p*2
    return x*np.interp(t,[0,.34,.42],[1,1,0])[:,None]
if not ARGS or 'wade' in ARGS or ARGS[0] not in ('bell','rain','wave'):
  for i in range(3):
    x=wade(i); x=x/np.abs(x).max()*.5; subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','64k',f'{OUT}/w-wade-{i+1}.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print('w-wade',i+1,os.path.getsize(f'{OUT}/w-wade-{i+1}.mp3')//1024,'KB')
for k,fn in ({'w-rain':rain} if 'rain' in ARGS else {} if ARGS and ARGS[0] in ('wade','bell','wave') else {'w-brook':brook,'w-rain':rain}).items():
    x=fn(); x=np.stack([band(x[:,c],60,12000,3) for c in(0,1)],1); r=np.sqrt((x**2).mean()); x=np.tanh(x/r*.075*1.15)/1.15; x=np.concatenate([x[-int(.2*SR):],x,x[:int(.4*SR)]])
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','56k',f'{OUT}/{k}.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print(k,round(np.abs(x).max(),2),os.path.getsize(f'{OUT}/{k}.mp3')//1024,'KB')
# w-bell   the chapel's bell in the village: G, with a major third in it (0, 4, 7 and 12 half notes), bright and round, never the sad small third of old church bells
if 'bell' in ARGS or not ARGS:
    n=int(3.4*SR); t=np.arange(n)/SR; r=np.random.default_rng(12); x=np.zeros((n,2)); f0=392.
    for k,(q,a,d) in enumerate(((.5,.55,1.3),(1,1.,.95),(2**(4/12),.42,.62),(2**(7/12),.30,.55),(2,.62,.48),(2**(16/12),.22,.30),(3,.24,.24),(4.02,.15,.16),(5.4,.07,.09))):
        for c in (0,1): x[:,c]+=a*np.sin(2*np.pi*f0*q*(1+(c-.5)*.0011)*t+k*.7)*np.exp(-t/d)*(1+.05*np.sin(2*np.pi*(1.1+.2*k)*t+c))
    x+=band(r.standard_normal(n),1800,6500,2)[:,None]*np.exp(-t/.012)[:,None]*.10; x*=(np.clip(t/.003,0,1)*np.interp(t,[0,2.9,3.4],[1,1,0]))[:,None]; x=x/np.abs(x).max()*.62
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','72k',f'{OUT}/w-bell.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print('w-bell',os.path.getsize(f'{OUT}/w-bell.mp3')//1024,'KB')
if 'wave' in ARGS or not ARGS:
    n=int(5.4*SR); t=np.arange(n)/SR; r=np.random.default_rng(77); x=np.zeros((n,2))
    for c in (0,1):
        z=r.standard_normal(n); low=band(z,90,420,2); mid=band(r.standard_normal(n),420,2200,2); hi=band(r.standard_normal(n),2200,7200,2); low,mid,hi=[y/np.sqrt((y**2).mean()) for y in (low,mid,hi)]; fizz=1+.35*np.interp(t,np.arange(0,5.6,.055),r.random(len(np.arange(0,5.6,.055)))*2-1)
        x[:,c]=low*np.interp(t,[0,.5,1.1,2.0,3.2,5.4],[.10,.75,.95,.34,.12,0])+mid*np.interp(t,[0,.7,1.4,2.3,3.4,5.4],[.05,.55,.80,.40,.24,0])+hi*fizz*np.interp(t,[0,1.0,1.8,2.45,3.3,4.6,5.4],[0,.12,.42,.40,.34,.12,0])
    x*=np.interp(t,[0,.08,4.7,5.4],[0,1,1,0])[:,None]; x=x/np.abs(x).max()*.5
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','40k',f'{OUT}/w-wave.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print('w-wave',os.path.getsize(f'{OUT}/w-wave.mp3')//1024,'KB')
