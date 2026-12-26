# stamp-cine-sounds.py: the sound of Stamp the Word's opening film (assets/sfx/st-film.mp3)
# and the heavy stamp under its 3, 2, 1 (st-press.mp3, st-press-last.mp3), and of its ending
# (st-end2.mp3: five papers stamped, all of them held up, the great stamp once more; marks: E there).
#   python3 tools/stamp-cine-sounds.py PACKS_DIR [outdir]
# st-film is one piece, ten seconds, cut to the film's own marks (T in stamp-cine3d.js): wind
# and a choir-like air over the clouds, the river, birds, twelve notes of a harp for the twelve
# fruits, the doors, the hall, the pencil that falls. In F, like the game's music. No voices.
# Steps, paper, wood and the stamp are Kenney's (CC0, no credit needed); the rest is made here.
# The call at the end is played by the band of tools/band.py: set BAND_SAMPLES as it says there (vsco-2-ce is enough). Needs numpy and ffmpeg.
import numpy as np, subprocess, sys, os
here=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here,'kenney-sounds.py')).read().split('# ── Stamp the Word ──')[0])   # the same knives and glue
src=open(os.path.join(here,'band.py')).read(); _A={}; exec(src[src.index('def aah('):src.index("OUT=os.path",src.index('def aah('))])
L=10.6; S=lambda d=L: np.zeros((int(d*SR),2))
def add(m,x,at,g=1.,pan=0.):
    if isinstance(x,tuple): x,h=x; at-=h
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    i=int(round(at*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(m)-i)
    if n>0: m[i:i+n]+=g*x[:n]
def noise(seed,lo,hi,o=2): r=np.random.default_rng(seed); return np.stack([band(r.standard_normal(int(L*SR)),lo,hi,o) for _ in (0,1)],1)
def ride(x,pts): t=np.arange(len(x))/SR; return x*np.interp(t,[p[0] for p in pts],[p[1] for p in pts])[:,None]
def norm(x): return x/np.sqrt((x**2).mean())*.1
t=np.arange(int(L*SR))/SR; m=S()
def wob(a,b,seed): r=np.random.default_rng(seed); return 1+a*np.interp(t,np.arange(0,L+b,b),r.uniform(-1,1,int(L/b)+2))
# the wind over the clouds, falling away as the camera comes down to the water
w=norm(noise(1,180,900))*wob(.45,.7,5)[:,None]+norm(noise(2,900,3200))*(.32*wob(.6,.5,6))[:,None]
m+=ride(w,[(0,.4),(.35,1.1),(1.4,.75),(2.6,.55),(3.2,.3),(5,.26),(6.6,.42),(7.2,.75),(7.32,0),(L,0)])*.62
# the air: a choir with no words, F C Bb C F
def chord(ns,at,d,g):
    for i,n in enumerate(ns):
        x=aah(n,d,i,7).astype(float); k=np.arange(len(x))/SR; x*=(np.minimum(k/.55,1)*np.clip((d-k)/.6,0,1))[:,None]; add(m,x,at,g)
chord([53,60,65,69,72],.25,2.75,.62); chord([48,60,64,67,72],2.55,1.5,.5); chord([46,58,65,70,74],3.75,1.55,.6); chord([53,60,65,69,77],4.95,1.75,.66); chord([48,60,67,70,76],6.35,1.2,.95); chord([53,60,65,69],7.25,1.9,.55); chord([53,60,64,67],8.75,1.35,.34)
# the river: far first, then right under the lens, roaring at the falls
r1=norm(noise(3,300,1700))*wob(.3,.13,7)[:,None]; r2=norm(noise(4,1700,7000))*wob(.5,.09,8)[:,None]
m+=ride(r1+r2*.62,[(0,0),(1.2,.05),(2.6,.22),(2.75,1.0),(3.3,1.15),(4.1,1.35),(4.75,.95),(5.0,.42),(6.4,.24),(7.28,.12),(7.32,0),(L,0)])*.85
g=np.random.default_rng(11)
for i in range(64): # drops
    at=2.75+g.uniform(0,3.6); f=g.uniform(700,2100); d=.05; q=T(d); x=np.sin(2*np.pi*(f*q+f*4*q*q))*np.exp(-q*60)*np.minimum(q/.003,1); add(m,x,at,.055 if at<4.9 else .03,g.uniform(-.8,.8))
# birds
def bird(at,f,n,g_,pan):
    for k in range(n): q=T(.075); add(m,np.sin(2*np.pi*np.cumsum(f*(1+.22*np.sin(np.pi*q/.075)+.05*k))/SR)*np.sin(np.pi*q/.075)**2,at+k*.105,g_,pan)
bird(1.75,3000,3,.045,.6); bird(3.45,2700,4,.05,-.6); bird(4.35,3300,3,.045,.5); bird(5.7,2900,3,.035,-.7)
# twelve notes, one for each fruit, as the tree comes into view
def pluck(f,d=1.3,br=.5): q=T(d); x=sum((1/h**1.55)*np.sin(2*np.pi*f*h*q*(1+.0004*h*h))*np.exp(-q*(3.2+h*1.7*br)) for h in range(1,9)); x[:60]*=np.linspace(0,1,60); return x
for i,n in enumerate([65,69,72,74,77,81,84,86,89,93,96,101]): add(m,pluck(440*2**((n-69)/12)),5.02+i*.082,.20-.006*i,-.6+i*.11)
for i,n in enumerate([89,96,101]): add(m,pluck(440*2**((n-69)/12),1.2),.98+i*.09,.085,.3-.3*i)      # first sight of the top
# the doors, and in
x=ken('doorOpen_1'); add(m,band(x/np.abs(x).max(),80,3000),6.44,.30); x=ken('creak2'); add(m,fade(band(x/np.abs(x).max(),150,2600)[:int(.7*SR)],.02,.2),6.46,.16)
add(m,whoosh(1.0,250,3400,.8),6.36,.26)
# the hall: a big quiet room; everybody sits down, papers, one pencil
h=S()
for at,n,p in ((7.42,1,-.5),(7.58,3,.4),(7.80,0,-.2),(7.95,2,.7),(8.16,4,-.7)): add(h,hit(f'footstep_wood_00{n}',d=.16,hi=3500),at,.20,p)
for at,n,p in ((7.62,'bookFlip1',.5),(8.02,'bookFlip3',-.5),(8.62,'bookFlip2',.3),(9.15,'card-slide-1',-.4)): x=band(ken(n),300,7000); add(h,fade(x/np.abs(x).max(),.01,.05),at,.13,p)
add(h,hit('bookPlace1',hi=3000),7.72,.20,-.4); add(h,hit('bookPlace3',hi=3000),8.4,.16,.5); add(h,hit('impactWood_light_001',d=.12),8.88,.16,.1)
for i,(at,k) in enumerate(((9.29,.34),(9.63,.17),(9.80,.09),(9.90,.05))): add(h,hit('impactWood_light_003',d=.12,rate=1.5+.1*i),at,k,-.35)      # the pencil, where it lands in the picture
for c in (0,1): h[:,c]=hall(h[:,c],1.4,.20,3000)
m+=h*1.9; m+=ride(norm(noise(9,90,500)),[(0,0),(7.29,0),(7.34,.45),(9.6,.45),(10,.0),(L,0)])
# the great stamp comes: its shadow of wind
add(m,whoosh(.62,160,2400,.55),9.42,.75); add(m,thud(60,46,.6,2)*np.linspace(0,1,int(.6*SR)),9.45,.10)
m[:,0]=band(m[:,0],45); m[:,1]=band(m[:,1],45); m*=np.interp(t,[0,.12,10.02,10.35,L],[0,1,1,0,0])[:,None]
def loud2(x): y=np.maximum(np.convolve(band(x.mean(1),250)**2,np.ones(int(.4*SR))/int(.4*SR),'same'),1e-12); return 10*np.log10(y)
db=loud2(m); m*=10**((-21.5-np.percentile(db[int(.5*SR):int(9.9*SR)],90))/20); m=np.tanh(m*1.25)/1.25
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','96k','-map_metadata','-1',os.path.join(OUT,'st-film.mp3')],input=m[:int(10.4*SR)].astype('<f4').tobytes(),check=True)
db=loud2(m); print('st-film peak %.2f bytes %d'%(np.abs(m).max(),os.path.getsize(os.path.join(OUT,'st-film.mp3'))),' '.join('%.1f:%.0f'%(k/2,db[int(k/2*SR)]) for k in range(0,21)))
# one press of the great stamp: wood on stone, a deep floor, the hall answering; then it rises and comes down again
for name,last in (('st-press',0),('st-press-last',1)):
    x=new(1.15 if last else .82); at=.03
    put(x,hit('impactPlank_medium_001',d=.3,rate=.72),at,.85); put(x,hit('impactPunch_heavy_000',d=.3,rate=.8),at,.7); put(x,hit('impactWood_heavy_001',d=.3,rate=.7),at,.45); put(x,hit('bookPlace2',.004,.12,300,4500),at,.4)
    put(x,thud(150,41,.6,6.5),at,.9); put(x,hit('impactPlate_heavy_002',d=.4,rate=.75,hi=2600),at,.16); x=hall(x,1.1 if last else .7,.20,2600)
    if not last: put(x,whoosh(.34,220,2200,.28),.80+at-.34,.16)
    save(name,x,-17.5,.3 if last else .02)
# the ending, 6.6 seconds: the stamps go along the front desks, my own last; the papers go up; the great stamp leaves a golden seal
L=6.9; t=np.arange(int(L*SR))/SR; m=S(L); h=S(L)
for i,at in enumerate((.42,.65,.88,1.11,1.34)):
    big=2.6 if i==4 else 1.8+.1*i; p=-.5+.12*i
    add(h,hit('impactWood_light_00%d'%(0,2,4,1,2)[i],d=.14,rate=.9),at,.34*big,p); add(h,hit('bookPlace%d'%(1,3,2,3,1)[i],hi=4200),at,.30*big,p); add(h,thud(150,70,.12,20),at,.16*big,p)
    add(m,pluck(440*2**(((65,69,72,77,81)[i]-69)/12),1.1),at+.03,.08*big,p)
for at,p in ((.55,.6),(.79,-.7),(1.02,.4),(1.22,.7)): add(h,hit('impactWood_light_003',d=.1,rate=1.1),at,.07,p)      # the rows behind
for at,n,p in ((1.92,'bookFlip1',.5),(1.98,'bookFlip3',-.5),(2.05,'bookFlip2',.1),(2.13,'bookFlip1',-.2)): x=band(ken(n),300,7000); add(h,fade(x/np.abs(x).max(),.01,.05),at,.17,p)      # up go the papers
add(m,whoosh(.5,300,3800,.6),1.72,.26)
for i,n in enumerate([53,57,60,65,69,72,77,81,84,89,93,96]): add(m,pluck(440*2**((n-69)/12),1.6),1.98+i*.045,.17-.005*i,-.6+i*.1)
chord([53,60,65,69,72,77],1.95,1.35,.95); chord([55,58,62,67,74,79],3.0,1.3,.9)
chord([53,60,65,69,77,81],4.13,2.5,1.35)
add(m,whoosh(.55,160,2400,.5),3.63,.55); at=4.15
for x,g in ((hit('impactPlank_medium_001',d=.3,rate=.72),.85),(hit('impactPunch_heavy_000',d=.3,rate=.8),.7),(hit('impactWood_heavy_001',d=.3,rate=.7),.45),(thud(150,41,.6,6.5),.9),(hit('impactPlate_heavy_002',d=.4,rate=.75,hi=2600),.18)): add(h,x,at,g*1.0)
for i,n in enumerate([65,72,77,81,84,89,93,96,101]): add(m,pluck(440*2**((n-69)/12),2.0),4.24+i*.04,.19-.008*i,-.5+i*.12)      # and there it stands
for i,n in enumerate([89,93,96,101,96,101]): add(m,pluck(440*2**((n-69)/12),1.3),4.95+i*.11,.075,.5-.2*i)
# "cheerful celebration sound at the end like in fast & victorious" (the owner, 26 Dec 2026): as "Well done, everyone!" comes, real trumpets,
# horns, trombones and timpani play a short call that lands with the golden seal, and the same crowd as there cheers, a little higher and
# nearer, so that it isn't one recording twice when the podium's own fanfare follows. In F, over the choir
import importlib.util as _u; _s=_u.spec_from_file_location('band',os.path.join(here,'band.py')); B=_u.module_from_spec(_s); _s.loader.exec_module(B)
j=S(L)
def horn(k,n,at,d,g=1.,pan=0.,v=.95,rel=.10):
    x=B.note(k,n,v)[:int((d+rel)*SR)].astype(float).copy(); r=int(rel*SR); q=np.arange(len(x))/SR; x*=(np.clip((d+rel-q)/rel,0,1)**1.5)[:,None]; add(j,x,at-.012,g,pan)
CALL=((2.26,.10,72),(2.41,.10,72),(2.56,.10,72),(2.71,.26,77),(3.01,.26,79),(3.31,.26,82),(3.61,.10,79),(3.76,.10,79),(3.91,.18,82))
UNDER={72:(69,65),77:(72,69),79:(74,70),82:(79,74)}
for at,d,n in CALL:
    k='tpts' if d<.2 else 'tpt'
    horn(k,n,at,d,1.0,-.15); horn(k,UNDER[n][0],at,d,.62,.30); horn('tbs' if d<.2 else 'tb',UNDER[n][1]-12,at,d,.50,.12)
for n,g,p in ((84,.80,-.15),(81,.85,-.30),(77,.80,.28)): horn('tpt',n,4.15,1.25,g,p,rel=.5)
for n,g,p in ((65,.62,-.45),(69,.55,.45),(53,.60,.12),(60,.50,.05)): horn('hn' if n>60 else 'tb',n,4.15,1.35,g,p,rel=.5)
_q=B.Song(120,8); 
for at,n,v in ((2.71,41,.7),(3.01,43,.55),(3.31,43,.6),(3.91,48,.7),(4.03,48,.75),(4.15,41,1.)): B.timp(_q,'t',n,at/_q.beat,v,1.5)
_t=_q.bus('t')[:len(j)].astype(float); j[:len(_t)]+=_t*.55
crash=B.load(B.V+'VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_ff_loose.wav',3).astype(float); crash/=np.abs(crash).max(); add(j,crash*np.exp(-np.arange(len(crash))/SR*1.5)[:,None],4.15,.16)
for c in (0,1): j[:,c]=hall(j[:,c],1.5,.22,5200)
j*=.33/np.sqrt((j[int(4.2*SR):int(5.0*SR)]**2).mean())
def crowd(frm,semi,at,g,pts,swap):   # Fast & Victorious' own cheer
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',os.path.join(HERE,'cheer.mp3'),'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)[int(frm*SR):]
    x=B.shift(x,semi).astype(float); x=x[:,::-1] if swap else x; x/=np.sqrt((x[:SR]**2).mean()); q=np.arange(len(x))/SR; add(m,x*np.interp(q,*zip(*pts))[:,None],at,g)
m*=np.interp(t,[0,2.0,2.35,L],[1,1,.42,.42])[:,None]      # the choir makes room for them
crowd(.05,2.2,2.12,.140,((0,.5),(.3,1),(1.5,.75),(2.1,.55),(2.7,0),(9,0)),0); crowd(.35,1.1,4.12,.165,((0,.4),(.18,1),(1.1,.8),(2.3,0),(9,0)),1)
for c in (0,1): h[:,c]=hall(h[:,c],1.4,.20,3000)
m+=h*1.7+j
m[:,0]=band(m[:,0],45); m[:,1]=band(m[:,1],45); m*=np.interp(t,[0,.05,5.7,6.6,L],[0,1,1,0,0])[:,None]
db=loud2(m); m*=10**((-19.5-np.percentile(db[int(.4*SR):int(5.8*SR)],90))/20); m=np.tanh(m*1.25)/1.25
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','96k','-map_metadata','-1',os.path.join(OUT,'st-end2.mp3')],input=m[:int(6.6*SR)].astype('<f4').tobytes(),check=True)
db=loud2(m); print('st-end2 peak %.2f bytes %d'%(np.abs(m).max(),os.path.getsize(os.path.join(OUT,'st-end2.mp3'))),' '.join('%.1f:%.0f'%(k/2,db[int(k/2*SR)]) for k in range(0,14)))
