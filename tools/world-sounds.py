# world-sounds.py: the sounds of the world's places, drawn by code like the race maps' (race-places.py): nothing sampled, no credit, no key.
#   w-brook   the river through the village: water over stones, close by. No animal, nobody's voice
#   python3 tools/world-sounds.py [out dir]     needs numpy and ffmpeg
import importlib.util, os, subprocess, sys
import numpy as np
here=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(here,'..','assets','sfx'); sys.argv=sys.argv[:1]
src=open(os.path.join(here,'race-places.py')).read().split("if __name__=='__main__'")[0].replace('D=28','D=20').replace('default_rng(1225)','default_rng(2212)'); G={'__file__':os.path.join(here,'race-places.py'),'__name__':'kit'}; exec(compile(src,'race-places.py','exec'),G); globals().update({k:v for k,v in G.items() if not k.startswith('__')})
def brook():
    a=far(norm(drops(95,(480,1700))),.35,.18,5200); b=far(norm(drops(38,(240,620))),.4,.2,2600); rush=wide(420,2700,1,.3)*slow([(2,1,0),(5,.5,1.1),(9,.25,.6)],.55)
    return a*1.25*np.array([[.8,1.05]])+b*.95*np.array([[1.05,.8]])+rush*.22+wide(110,380,1,.3)*.16
for k,fn in {'w-brook':brook}.items():
    x=fn(); x=np.stack([band(x[:,c],60,12000,3) for c in(0,1)],1); r=np.sqrt((x**2).mean()); x=np.tanh(x/r*.075*1.15)/1.15; x=np.concatenate([x[-int(.2*SR):],x,x[:int(.4*SR)]])
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','56k',f'{OUT}/{k}.mp3'],input=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(),check=True); print(k,round(np.abs(x).max(),2),os.path.getsize(f'{OUT}/{k}.mp3')//1024,'KB')
