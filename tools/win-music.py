# The music of Impostor's ending (podium3d-side.js). The owner, 26 Dec 2026: "more dramatic, triumphant, and longer".
# Played by tools/band.py from recordings given away under CC0 (VSCO 2 CE alone: trumpets, horns, trombones, tuba, strings,
# harp, glockenspiel, timpani, drums, cymbals); the choir is drawn from numbers. No credit needed.
#   i3-win-wait  the wait: 5.4 s that end on the blow. The same for both sides, so it tells nobody anything
#   i3-win-town  the civilians have won: D major, up to E when the picture goes outside
#   i3-win-wolf  the impostors have won: sly low brass, then A major for everybody
#   i3-win-end   the last chord alone, for whoever skips
# 144 a minute. Every cut of the film falls on a bar: beats() in podium3d.js. Bar 0 is the moment they are there.
#   BAND_SAMPLES=/a/folder python3 tools/win-music.py [one of the names]
from band import *
P=V+'Percussion/'
BDR=lambda:Hits(G(P+'BDrumNewhit_v*'),layer=r'_v(\d)_',sec=3); SNR=lambda:Hits(G(P+'Snare2-HitSN*'),layer=r'_v(\d)_',sec=2); CRA=lambda:Hits(G(P+'cymbal-crash1_ff*')+G(P+'cymbal-crash1_mf*'),layer='zzz',sec=6)
SUS=lambda n:Hits([P+f'susCymb1-cresc-{n}_v1.wav'],layer='zzz',sec=9); TAM=lambda:Hits(G(P+'Tamb1-Hit_v2*'),layer='zzz',sec=1); GONG=lambda:Hits([P+'gongHit_f.wav'],layer='zzz',sec=8)
ROLL=lambda:Hits([P+'Snare2-rollSN_v3_rr1_Sum.wav'],layer='zzz',sec=6)
def cheer(s,at,g=1,cut=None):
    x=load(os.path.join(OUT,'cheer.mp3')); x=x/np.abs(x).max()*.5
    if cut: x=x[:int(cut*SR)].copy(); k=int(.4*SR); x[-k:]*=np.linspace(1,0,k)[:,None]
    s.put('crowd',x.astype(np.float32),at,g,0,human=0)
def swell(s,h,end,g=1,name='cy'):
    """a cymbal that grows and is loudest at `end` (in beats)"""
    x=h.hit(.9); k=int(np.argmax(env(x,60))); n=min(k,int(end*s.beat*SR)); y=x[k-n:k+int(.12*SR)].copy(); y[-int(.1*SR):]*=np.linspace(1,0,int(.1*SR))[:,None]; y[:200]*=np.linspace(0,1,200)[:,None]; s.put(name,y,end-n/SR/s.beat,g,0,human=0)
def choirs(s,ch,start,beats,g=1): 
    for m in ch: s.put('choir',(lambda y:y*np.minimum(1,np.minimum(np.arange(len(y))/(.06*SR),(len(y)-np.arange(len(y)))/(.25*SR)))[:,None].astype(np.float32))(aah(m,beats*s.beat+.2)),start,g)
def chord(s,b,notes,d,v=.9,low=None,short=False):
    """brass and strings on one chord: notes from the bottom"""
    s.play('tb','tbs' if short else 'tb',[(notes[:2],d)],start=b,v=v,leg=.95,pan=.15); s.play('hn','hns' if short else 'hn',[(notes[1:],d)],start=b,v=v,leg=.95,pan=-.25)
    if low: s.play('tuba','tubas',[(low,min(d,1))],start=b,v=v); s.play('str','vc',[([low+12 if low<36 else low],d)],start=b,v=v,leg=1.0,pan=.3)
    if not short: s.play('str','vla',[(notes[1:],d)],start=b,v=v,leg=1.0,pan=.15,g=.8)
MIX=dict(tpt=(-1,-9,None),hn=(-3,-7,None),tb=(-3,-9,None),tuba=(-6,-14,None),str=(-6,-8,None),run=(-8,-8,None),harp=(-9,-8,None),bell=(-13,-7,None),timp=(-3,-12,None),bd=(-4,-12,None),sn=(-9,-12,None),cy=(-10,-10,None),choir=(-10,-5,None),crowd=(-9,-14,None),pop=(-12,-6,[(40,0),(400,0),(1500,-10),(6000,-30)]))
def done(s,target,sec,fadeout=1.2,ride=None):
    x=level(s,{k:MIX[k] for k in s.t},room(s.n,2.1,5200),target,ride); n=int(sec*SR); x=x[:n].copy(); k=int(fadeout*SR)
    if k: x[-k:]*=(np.cos(np.linspace(0,np.pi,k))*.5+.5)[:,None]
    return s,x.astype(np.float32)
def save(name,x):
    p=TMP+name+'.wav'; wav(x,p); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a','96k','-map_metadata','-1',f'{OUT}/{name}.mp3'],check=True)

def wait():
    """the band holds one low note, and everything rises towards the blow"""
    s=Song(144,8,3); E=5.4/s.beat; bd=BDR(); r=ROLL()
    for i,(d,g) in enumerate([(0,.5),(4,.62),(8,.8)]): s.hit('bd',bd,d,.55+i*.12,g); timp(s,'timp',45,d,.6+i*.1)
    n=0; b=1.0
    while b<E-.12: timp(s,'timp',45,b,.16+.62*(b/E)**2.2); b+=.25 if b>8 else .5
    s.play('str','vlnt',[(['A3','E4'],4),(['A3','E4','A4'],4),(['A4','E5'],E-8-.15)],start=0,v=.55,leg=1.0,rel=.06,att=.5,g=.8); s.play('str','vc',[('A2',E-.15)],start=0,v=.7,leg=1,rel=.06,att=.3)
    s.play('hn','hn',[('A3',2),('B3',1),('C#4',1),('E4',1),('F#4',1),('G4',E-8-1.6)],start=6-.0,v=.7,leg=1.0,rel=.08,g=.8)
    s.play('tpt','tpts',[('A4',.5),('A4',.5),('A4',.5),('A4',.5),('A4',.25),('A4',.25),('A4',.25),('A4',.25)],start=E-3.4,v=.6,g=.8)
    x=r.hit(.8); x=np.concatenate([x[:int(1.6*SR)]]*3)[:int(2.2*SR)].copy(); x*=np.linspace(.05,1,len(x))[:,None]**1.6; x[-200:]*=np.linspace(1,0,200)[:,None]; s.put('sn',x.astype(np.float32),E-2.2/s.beat-.1,1,human=0); swell(s,SUS('Median'),E-.05,1.2)
    s,x=done(s,-18,5.4,.05); x=x*np.linspace(.55,1,len(x))[:,None]; return s,x.astype(np.float32)

def town():
    s=Song(144,14,5); bd,sn,cr,ta=BDR(),SNR(),CRA(),TAM(); A=lambda b,k=1:(s.hit('cy',cr,b,.9,k),s.hit('bd',bd,b,.95,1))
    CH=[(0,4,['D3','A3','D4','F#4'],38),(4,2,['G3','B3','D4','G4'],43),(6,2,['A3','C#4','E4','A4'],45),(8,2,['B2','F#3','B3','D4'],35),(10,1,['G3','B3','D4','G4'],43),(11,1,['A3','C#4','E4','A4'],45),
        (12,4,['D3','A3','D4','F#4'],38),(16,2,['G3','B3','D4','G4'],43),(18,2,['A3','C#4','E4','G4'],45),
        (20,4,['E3','B3','E4','G#4'],40),(24,2,['A3','C#4','E4','A4'],45),(26,2,['B2','F#3','B3','D#4'],35),(28,1,['C#3','G#3','C#4','E4'],37),(29,1,['A3','C#4','E4','A4'],45),(30,2,['B2','F#3','B3','D#4'],35),(32,9,['E3','B3','E4','G#4'],40)]
    for b,d,n,l in CH: chord(s,b,[midi(k) for k in n],d,.92 if b<8 or b>=20 else .72,l-12 if l>40 else l); timp(s,'timp',l+12 if l<40 else l,b,.85)
    # the call, high and bright; the answer in the horns while the crowd is seen; and once more a step higher, outside
    call=[('D5',1.5),('A4',.5),('D5',1),('E5',1), ('F#5',.75),('G5',.25),('F#5',1),('E5',1),('C#5',1), ('D5',2)]
    s.play('tpt','tpt',call,start=0,v=.92,leg=.93,vib=.6); s.play('tpt','tpt',[('F#4',1.5),('F#4',.5),('A4',1),('A4',1),('D5',.75),('D5',.25),('B4',1),('C#5',1),('A4',1),('F#4',2)],start=0,v=.8,leg=.93,g=.7,pan=-.2)
    s.play('tpt','tpts',[(['A4','D5'],.5),(['A4','D5'],.5),(['B4','D5'],1),(['C#5','E5'],1)],start=9,v=.9,g=.8)
    s.play('hn','hn',[('F#4',1.5),('E4',.5),('D4',1),('A3',1),('B3',1),('D4',1),('C#4',1),('E4',1)],start=12,v=.85,leg=1.0,g=1.2,pan=-.2)
    s.play('str','vln',[('F#5',1.5),('E5',.5),('D5',1),('A5',1),('G5',1),('B5',1),('A5',1),('G5',1)],start=12,v=.75,leg=1.0,att=.03,pan=-.3)
    s.play('tpt','tpt',[('E5',1.5),('B4',.5),('E5',1),('F#5',1),('G#5',1.5),('A5',.5),('F#5',1),('D#5',1),('E5',.75),('F#5',.25),('G#5',1),('F#5',1),('A5',1),('B5',5)],start=20,v=.97,leg=.95,vib=.7)
    s.play('tpt','tpt',[('G#4',1.5),('G#4',.5),('B4',1),('B4',1),('E5',1.5),('E5',.5),('D#5',1),('B4',1),('G#4',1),('E5',1),('D#5',1),('F#5',1),('G#5',5)],start=20,v=.9,leg=.95,g=.75,pan=-.2)
    # runs in the strings, harp and bells for the sky
    up=lambda a:[(k,.25) for k in a]; s.play('run','vlns',up(['E5','F#5','G#5','A5','B5','A5','G#5','F#5']*2+['A5','B5','C#6','B5','A5','G#5','F#5','E5']+['D#5','E5','F#5','G#5','A5','B5','C#6','D#6']),start=20,v=.8,pan=-.35)
    s.play('harp','harp',up(['B3','E4','G#4','B4','E5','G#5','B5','E6']),start=19,v=.8,pan=.3); s.play('harp','harp',up(['B3','E4','G#4','B4','E5','G#5','B5','E6']),start=31,v=.8,pan=.3)
    s.play('bell','glock',[('E6',1.5),('B5',.5),('E6',1),('F#6',1),('G#6',1.5),('A6',.5),('F#6',1),('D#6',1)],start=20,v=.7,pan=.25); s.play('bell','glock',[('E6',.5),('G#6',.5),('B6',2)],start=32,v=.8)
    choirs(s,[62,66,69,74],0,4,1); choirs(s,[64,68,71,76],20,4); choirs(s,[69,73,76],24,2); choirs(s,[66,71,75],26,2); choirs(s,[64,68,71,76,80],32,6,1.2)
    # drums: a march that never sits down
    for b in range(0,32,4):
        L='X..xx.x.X..xxxxx' if b not in(12,16) else 'x...x...x...x.xx'; s.pat('sn',sn,L,[b//4],.72 if b not in(12,16) else .45)
        for q in ([0,2,3] if b not in(12,16) else [0,2]): s.hit('bd',bd,b+q,.75,.8)
        s.pat('sn',ta,'x.x.x.x.x.x.x.x.',[b//4],.4,.35,.3)
    for i in range(8): s.hit('sn',sn,30+i*.25,.45+.06*i)
    A(0,1.2); A(8,.8); A(20,1.2); A(32,1.4); swell(s,SUS('Short'),20-.02,.9); swell(s,SUS('Short'),32-.02,1); 
    for i,b in enumerate([33,34,34.5,35,35.25,35.5,35.75,36]): timp(s,'timp',40+12*(i%2==1)*0,b,.55+.05*i)
    s.hit('bd',bd,36,.95,1); s.hit('cy',cr,36,.9,1); s.play('tpt','tpts',[(['E5','G#5','B5'],1)],start=36,v=.95,g=.9)
    cheer(s,.6,1); cheer(s,8,1.5); cheer(s,20.5,.8); cheer(s,32.6,1.5)
    return done(s,-15.5,19.5,2.6,[(0,0),(3,-4.5),(4.5,-2),(5,.5),(8,1.5)])

def wolf():
    s=Song(144,15,9); bd,sn,cr,ta=BDR(),SNR(),CRA(),TAM(); go=GONG()
    s.hit('cy',cr,0,.95,1.2); s.hit('cy',go,0,.9,.7); s.hit('bd',bd,0,.98,1.1); timp(s,'timp',45,0,1)
    chord(s,0,[midi(k) for k in('A2','E3','A3','C4')],1.4,.97,33); s.play('tpt','tpt',[(['A4','C5','E5'],1.2)],start=0,v=.97)
    # on tiptoe: low brass, plucked harp, and trumpets that wink
    walk=[('A2',.5),(None,.5),('C3',.5),(None,.5),('D3',.5),('D#3',.5),('E3',.5),(None,.5)]; s.play('tb','tbs',[(None,2)]+walk[4:]+walk,start=0,v=.85,pan=.15); s.play('tuba','tubas',[(None,2),('D2',.5),('D#2',.5),('E2',1),('A1',1),('C2',1),('D2',.5),('D#2',.5),('E2',1)],start=0,v=.85)
    s.play('tpt','tpts',[('E5',.5),('D#5',.5),('E5',.5),(None,.5),('C5',.5),('A4',.5),('B4',.5),('G#4',.5)],start=4,v=.75,g=.7,pan=-.2); s.play('run','vlns',[('A4',.5),('C5',.5),('E5',.5),('A5',.5)],start=2,v=.6,pan=-.3); s.play('harp','harp',[(['A3','E4'],1),(['C4','E4'],1),(['D4','F4'],1),(['E4','G#4'],1)],start=4,v=.7,pan=.3)
    for b in(2,3,4,5,6,7): s.hit('sn',sn,b+.5,.35)
    for b in(2,4,6): s.hit('bd',bd,b,.6,.7)
    # the crowd, seen from behind them: grand
    for b,d,n,l in[(8,2,('F3','A3','C4','F4'),41),(10,2,('E3','G#3','B3','E4'),40)]: chord(s,b,[midi(k) for k in n],d,.93,l-12); timp(s,'timp',l,b,.9)
    s.play('tpt','tpt',[('A4',.75),('C5',.25),('F5',1),('E5',.75),('D5',.25),('E5',1)],start=8,v=.92,leg=.93,vib=.5); s.hit('cy',cr,8,.85,.8); s.pat('sn',sn,'X..xx.x.X.xxxxxx',[2],.7); [s.hit('bd',bd,8+q,.8,.8) for q in(0,1.5,2,3)]
    # the town has to laugh: light and bouncing
    for b,n,l in[(12,('C4','E4','G4'),48),(14,('B3','D4','G4'),47),(16,('A3','C4','E4'),45),(17,('F3','A3','C4'),41),(18,('G3','B3','D4'),43),(19,('E3','G#3','B3'),40)]:
        q=1 if b>=16 else 2
        for i in range(q): s.play('tuba','tubas',[(l-12,.5)],start=b+i,v=.65); s.play('hn','hns',[([midi(k) for k in n],.4)],start=b+i+.5,v=.6,pan=-.2); s.hit('bd',bd,b+i,.45,.5); s.hit('sn',ta,b+i+.5,.5,.5,.3)
    s.play('run','vlns',[('G5',.5),('E5',.25),('G5',.25),('C6',.5),('G5',.5),('F5',.5),('D5',.25),('F5',.25),('B5',.5),('G5',.5),('E5',.25),('F5',.25),('E5',.25),('C5',.25),('A5',.5),('F5',.5),('D5',.25),('E5',.25),('F5',.25),('G5',.25),('G#5',.5),('B5',.5)],start=12,v=.75,pan=-.3); s.play('bell','glock',[('G6',.5),('E6',.5),('C7',1),('F6',.5),('D6',.5),('B6',1)],start=12,v=.55,pan=.25)
    # ta-da: a bow
    chord(s,20,[midi(k) for k in('E3','G#3','B3','E4')],.4,.95,40,True); s.play('tpt','tpts',[(['G#4','B4','E5'],.4)],start=20,v=.95); chord(s,21,[midi(k) for k in('E3','G#3','D4','E4')],2.6,.95,28); s.play('tpt','tpt',[(['B4','D5','G#5'],2.6)],start=21,v=.95); timp(s,'timp',40,20,.9); timp(s,'timp',40,21,1); s.hit('cy',cr,21,.9,.8); s.hit('bd',bd,21,.9)
    for i in range(10): timp(s,'timp',40,21.5+i*.25,.35+.05*i)
    swell(s,SUS('Short'),24-.02,1)
    # outside, over the whole place: everybody's
    for b,d,n,l in[(24,4,('A2','E3','A3','C#4'),45),(28,2,('D3','A3','D4','F#4'),38),(30,2,('E3','B3','E4','G#4'),40),(32,1,('F#3','A3','C#4','F#4'),42),(33,1,('D3','A3','D4','F#4'),38),(34,2,('E3','B3','D4','G#4'),40),(36,9,('A2','E3','A3','C#4'),45)]: chord(s,b,[midi(k) for k in n],d,.93,l-12 if l>40 else l); timp(s,'timp',l if l>39 else l+12,b,.9)
    s.play('tpt','tpt',[('A4',1.5),('E4',.5),('A4',1),('B4',1),('C#5',1.5),('D5',.5),('B4',1),('E5',1),('A5',.75),('G#5',.25),('F#5',1),('E5',1),('G#5',1),('A5',5)],start=24,v=.96,leg=.95,vib=.7); s.play('tpt','tpt',[('E4',1.5),('C#4',.5),('E4',1),('G#4',1),('A4',1.5),('A4',.5),('G#4',1),('B4',1),('C#5',1),('A4',1),('B4',1),('D5',1),('C#5',5)],start=24,v=.9,leg=.95,g=.75,pan=-.2)
    s.play('str','vln',[('E5',2),('A5',2),('F#5',2),('G#5',2),('A5',1),('A5',1),('B5',2),('C#6',6)],start=24,v=.85,leg=1.02,att=.04,pan=-.3); s.play('bell','glock',[('A5',1.5),('E5',.5),('A5',1),('B5',1),('C#6',1.5),('D6',.5),('B5',1),('E6',1)],start=24,v=.7,pan=.25); s.play('bell','glock',[('A5',.5),('C#6',.5),('E6',2)],start=36,v=.8)
    s.play('harp','harp',[(k,.25) for k in('E3','A3','C#4','E4','A4','C#5','E5','A5')],start=23,v=.8,pan=.3); s.play('harp','harp',[(k,.25) for k in('E3','A3','C#4','E4','A4','C#5','E5','A5')],start=35,v=.8,pan=.3)
    choirs(s,[64,69,73],24,4); choirs(s,[66,69,74],28,2); choirs(s,[64,68,71],30,2); choirs(s,[64,69,73,76],36,6,1.2)
    for b in(24,28,32): s.pat('sn',sn,'X..xx.x.X..xxxxx',[b//4],.72); [s.hit('bd',bd,b+q,.75,.8) for q in(0,2,3)]; s.pat('sn',ta,'x.x.x.x.x.x.x.x.',[b//4],.4,.35,.3)
    for i in range(8): s.hit('sn',sn,34+i*.25,.45+.06*i)
    s.hit('cy',cr,24,.95,1.2); swell(s,SUS('Short'),36-.02,1); s.hit('cy',cr,36,.95,1.4); s.hit('bd',bd,36,.98,1)
    for i,b in enumerate([37,38,38.5,39,39.25,39.5,39.75,40]): timp(s,'timp',45,b,.55+.05*i)
    s.hit('bd',bd,40,.95,1); s.hit('cy',cr,40,.9,1); s.play('tpt','tpts',[(['C#5','E5','A5'],1)],start=40,v=.95,g=.9)
    for i,b in enumerate([24.6,25.4,26.1,27.2,27.9,28.7,29.6,30.3,31.2,32]): s.hit('pop',bd,b,.7+.25*(i%2),.8,[-.6,.5,-.2,.7,-.5][i%5])
    cheer(s,8,1.2); cheer(s,12.6,.8); cheer(s,24.6,.9); cheer(s,36.6,1.5)
    return done(s,-15.5,21.2,2.6,[(0,1),(.4,-4),(2,0),(3,-5),(5,0),(6,.5),(9,1.5)])

def end():
    s=Song(144,4,4); bd,cr=BDR(),CRA(); chord(s,0,[midi(k) for k in('D3','A3','D4','F#4')],4,.95,38); s.play('tpt','tpt',[(['F#4','A4','D5'],4)],start=0,v=.95,vib=.5); timp(s,'timp',50,0,1); s.hit('bd',bd,0,.95); s.hit('cy',cr,0,.95,1.2); choirs(s,[62,66,69,74],0,4); s.play('bell','glock',[('D6',.5),('F#6',.5),('A6',1)],start=0,v=.7); cheer(s,.4,1.2)
    return done(s,-16,3.6,1.6)
for k,f in {'i3-win-wait':wait,'i3-win-town':town,'i3-win-wolf':wolf,'i3-win-end':end}.items():
    if len(sys.argv)>1 and k not in sys.argv[1:]: continue
    s,x=f(); save(k,x); print(k,round(len(x)/SR,2),'s; loudness, peak, range:',lufs(x),flush=True)
