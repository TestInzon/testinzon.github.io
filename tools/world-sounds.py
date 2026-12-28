# world-sounds.py: the sounds of the world's places, drawn by code like the race maps' (race-places.py): nothing sampled, no credit, no key.
#   w-brook   the river through the village: water over stones, close by. No animal, nobody's voice
#   w-wade-1..3   a step through shallow water
#   python3 tools/world-sounds.py [out dir]     needs numpy and ffmpeg
import importlib.util, os, subprocess, sys
import numpy as np
here=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1] if len(sys.argv)>1 and sys.argv[1]!='wade' else os.path.join(here,'..','assets','sfx'); ARGS=sys.argv[1:]; sys.argv=sys.argv[:1]
src=open(os.path.join(here,'race-places.py')).read().split("if __name__=='__main__'")[0].replace('D=28','D=20').replace('default_rng(1225)','default_rng(2212)'); G={'__file__':os.path.join(here,'race-places.py'),'__name__':'kit'}; exec(compile(src,'race-places.py','exec'),G); globals().update({k:v for k,v in G.items() if not k.startswith('__')})
def brook():
    a=far(norm(drops(95,(480,1700))),.35,.18,5200); b=far(norm(drops(38,(240,620))),.4,.2,2600); rush=wide(420,2700,1,.3)*slow([(2,1,0),(5,.5,1.1),(9,.25,.6)],.55)
    return a*1.25*np.array([[.8,1.05]])+b*.95*np.array([[1.05,.8]])+rush*.22+wide(110,380,1,.3)*.16
def wade(i): # the leg pushes the water aside, and a few drops fall back
    r=np.random.default_rng(40+i); n=int(.42*SR); t=np.arange(n)/SR; z=r.standard_normal((n,2)); x=np.zeros((n,2))
    for c in (0,1): x[:,c]=band(z[:,c],380,2600+300*i,2)*np.interp(t,[0,.03,.09,.20,.42],[0,.8,1,.28,0])*(1+.35*np.sin(2*np.pi*(13+2*i)*t+c)); x[:,c]/=np.abs(x[:,c]).max()
    for _ in range(5+i):
        a=.08+.24*r.random(); f=520+900*r.random(); k=(t>a); u=t-a; p=.5+.4*(r.random()-.5); y=np.where(k,np.sin(2*np.pi*(f*u+f*5*u*u))*np.exp(-u*np.where(k,58,0))*np.clip(u*900,0,1),0)*.30; x[:,0]+=y*(1-p)*2; x[:,1]+=y*p*2
    return x*np.interp(t,[0,.34,.42],[1,1,0])[:,None]
if True:
  for i in range(3):
    x=wade(i); x=x/np.abs(x).max()*.5; subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','64k',f'{OUT}/w-wade-{i+1}.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print('w-wade',i+1,os.path.getsize(f'{OUT}/w-wade-{i+1}.mp3')//1024,'KB')
for k,fn in ({} if 'wade' in ARGS else {'w-brook':brook}).items():
    x=fn(); x=np.stack([band(x[:,c],60,12000,3) for c in(0,1)],1); r=np.sqrt((x**2).mean()); x=np.tanh(x/r*.075*1.15)/1.15; x=np.concatenate([x[-int(.2*SR):],x,x[:int(.4*SR)]])
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','56k',f'{OUT}/{k}.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print(k,round(np.abs(x).max(),2),os.path.getsize(f'{OUT}/{k}.mp3')//1024,'KB')
