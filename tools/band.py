# A band made of recordings: every note is one that somebody played and gave away
# under CC0 (public domain, no credit needed), put in time by race-day.py and
# stamp-by-stamp.py. Two sounds are drawn from numbers instead: the fast synth
# line and the choir behind the strings (no recorded choir is free to use).
#
#   BAND_SAMPLES=/a/folder python3 tools/race-day.py            all of a tune
#   BAND_SAMPLES=/a/folder python3 tools/stamp-by-stamp.py play one part of it
#
# The folder holds copies of these, each from its maker's own page, each CC0 1.0:
#   vsco-2-ce                        github.com/sgossner/VSCO-2-CE        trumpets, horns, trombones, strings, harp, glockenspiel, timpani, organ, clash cymbals
#   VCSL                             github.com/sgossner/VCSL             tubular bells, claps, big drum, marching snare, tambourine, cymbal swell
#   karoryfer.big-rusty-drums        github.com/sfzinstruments            drum kit
#   karoryfer.black-and-blue-basses  github.com/sfzinstruments            electric bass
#   fp-electric-guitar-FSBS-direct   github.com/freepats                  electric guitar, straight from its strings (the amplifier is amp())
#   fp-electric-guitar-FSBS-clean    github.com/freepats                  the same guitar, clean
# Needs numpy and ffmpeg.
import numpy as np, os, re, subprocess, glob, hashlib, tempfile, sys, wave
SR=44100
S=os.environ.get('BAND_SAMPLES','samples').rstrip('/')+'/'; V=S+'vsco-2-ce/'; TMP=tempfile.gettempdir()+'/band-cache/'; os.makedirs(TMP,exist_ok=True)
N={'c':0,'c#':1,'db':1,'d':2,'d#':3,'eb':3,'e':4,'f':5,'f#':6,'gb':6,'g':7,'g#':8,'ab':8,'a':9,'a#':10,'bb':10,'b':11}
def midi(s):
    m=re.match(r'^([a-gA-G][#b]?)(-?\d)$',s); return N[m.group(1).lower()]+12*(int(m.group(2))+1)
def load(p,sec=None):
    k=TMP+hashlib.md5((p+str(sec)).encode()).hexdigest()+'.npy'
    if os.path.exists(k): return np.load(k)
    a=['ffmpeg','-v','error','-i',p]+(['-t',str(sec)] if sec else [])+['-f','f32le','-ac','2','-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(a,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
    # start at the sound: 3 ms before it passes 4 % of its peak in the first second
    e=np.abs(x).max(1); pk=e[:SR].max() or 1; i=max(0,int(np.argmax(e>pk*.04))-130); x=x[i:]
    x[:60]*=np.linspace(0,1,60)[:,None]; np.save(k,x); return x
def pitch(x,lo=30,hi=2500):
    m=x.mean(1)[int(.08*SR):int(.08*SR)+32768]
    if len(m)<8192: m=x.mean(1); 
    m=m*np.hanning(len(m)); n=1<<17; f=np.abs(np.fft.rfft(m,n)); ac=np.fft.irfft(f**1.0); a=int(SR/hi); b=int(SR/lo)
    ac=ac[:b+2]; k=a+int(np.argmax(ac[a:b])); 
    top=ac[a:b].max()
    for j in range(a+1,b):
        if ac[j]>.88*top and ac[j]>=ac[j-1] and ac[j]>=ac[j+1]: k=j;break
    y0,y1,y2=ac[k-1:k+2]; k=k+.5*(y0-y2)/(y0-2*y1+y2+1e-12); return 69+12*np.log2(SR/k/440)
def shift(x,semi):
    if abs(semi)<.01: return x
    r=2**(semi/12); n=int((len(x)-4)/r); t=np.arange(n)*r+1; i=t.astype(int); f=(t-i)[:,None].astype(np.float32)
    a,b,c,d=x[i-1],x[i],x[i+1],x[i+2]
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
class Inst:
    """pat: a pattern with named groups n (note), v (layer), r (round robin)"""
    def __init__(s,d,pat,up=0,sec=6,keep=None):
        s.z={}; s.sec=sec; s.up=up; s.c={}
        for p in sorted(glob.glob(glob.escape(d)+'/*')):
            m=re.match(pat,os.path.basename(p))
            if not m: continue
            g=m.groupdict(); 
            if keep and not keep(g): continue
            s.z.setdefault(midi(g['n'])+up,{}).setdefault(g.get('v') or '1',[]).append(p)
        assert s.z,d
        s.rr=0
    def note(s,m,vel):
        k=min(s.z,key=lambda a:(abs(a-m),a)); L=sorted(s.z[k]); l=s.z[k][L[min(len(L)-1,int(vel*len(L)))]]
        s.rr+=1; p=l[s.rr%len(l)]
        if (p,m) not in s.c:
            x=shift(load(p,s.sec),m-k); s.c[(p,m)]=x/(np.sqrt((x[:SR//2]**2).mean())+1e-9)*.1
        return s.c[(p,m)]
class Hits:
    """unpitched: files sorted from soft to loud, by a layer number in the name"""
    def __init__(s,files,layer=r'v?l?(\d+)_rr',sec=3,norm=True):
        s.l={}; s.sec=sec; s.rr=0; s.c={}
        for p in files:
            m=re.search(layer,os.path.basename(p)); s.l.setdefault(int(m.group(1)) if m else 1,[]).append(p)
        s.k=sorted(s.l); assert s.k
    def hit(s,vel,tune=0):
        l=sorted(s.l[s.k[min(len(s.k)-1,int(vel*len(s.k)))]]); s.rr+=1; p=l[s.rr%len(l)]
        if (p,tune) not in s.c:
            x=shift(load(p,s.sec),tune); s.c[(p,tune)]=x/(np.abs(x).max()+1e-9)*.5
        return s.c[(p,tune)]
def G(p): return sorted(glob.glob(p))
B=V+'Brass/'; ST=V+'Strings/'; I=S+'VCSL/Idiophones/Struck Idiophones/'; M=S+'VCSL/Membranophones/Struck Membranophones/'; D=S+'karoryfer.big-rusty-drums/Samples/'
NAME=r'(?P<n>[A-Ga-g][#b]?\d)'
def defs():
    return dict(
    tpt=(B+'Trumpet/susvib',r'Sum_SHTrumpet_susvib_'+NAME+r'_v(?P<v>\d)'),
    tpts=(B+'Trumpet/stac',r'Sum_SHTrumpet_stac_'+NAME+r'_v(?P<v>\d)_rr(?P<r>\d)'),
    tptl=(B+'Trumpet/sus',r'Sum_SHTrumpet_sus_'+NAME+r'_v(?P<v>\d)'),
    hn=(B+'F Horn/sus',r'MOHorn_sus_'+NAME+r'_v(?P<v>\d)'),
    hns=(B+'F Horn/stac',r'MOHorn_stac_'+NAME+r'_v(?P<v>\d)'),
    tb=(B+'Tenor Trombone/sus',r'tenortbn_sus_'+NAME+r'_v(?P<v>\d)'),
    tbs=(B+'Tenor Trombone/stac',r'tenortbn_stac_'+NAME+r'_v(?P<v>\d)'),
    tubas=(B+'Tuba/stac',r'Tuba3_stac_'+NAME+r'_v(?P<v>\d)'),
    vln=(ST+'Violin Section/susVib',r'VlnEns_susVib_'+NAME+r'_v(?P<v>\d)'),
    vlns=(ST+'Violin Section/Spic',r'VlnEns_Spic_'+NAME+r'_v(?P<v>\d)'),
    vlnt=(ST+'Violin Section/Trem',r'VlnEns_Trem_'+NAME+r'_v(?P<v>\d)'),
    vla=(ST+'Viola Section/susvib',r'ViolaEns_susvib_'+NAME+r'_v(?P<v>\d)'),
    vc=(ST+'Cello Section/susvib',r'susvib_'+NAME+r'_v(?P<v>\d)'),
    vcs=(ST+'Cello Section/spic',r'spic_'+NAME+r'_v(?P<v>\d)'),
    harp=(ST+'Harp',r'KSHarp_'+NAME+r'_'),
    glock=(V+'Percussion/Glock',r'glock_medium_'+NAME),
    tub=(I+'Tubular Bells 1',r'chimes_'+NAME+r'_(?P<v>f|ff|fff)'),
    chime=(I+'Hand Chimes',r'sus_'+NAME+r'_'),
    bass=(S+'karoryfer.black-and-blue-basses/Samples/darkblack/reg',r'darkblack_'+NAME+r'_(?P<v>mf|f)_rr(?P<r>\d)'),
    basss=(S+'karoryfer.black-and-blue-basses/Samples/darkblack/stac',r'darkblack_'+NAME+r'_stac_rr(?P<r>\d)'),
    gtr=(S+'fp-electric-guitar-FSBS-direct/samples/bridge',NAME+r'_s\d_0(?P<r>\d)'),
    gtc=(S+'fp-electric-guitar-FSBS-clean/samples/bridge',NAME+r'_s\d_0(?P<r>\d)'),
    )
UP=dict(tpt=12,tpts=12,tptl=12,hn=12,hns=12,tb=12,tbs=12,tubas=12,vln=12,vlns=12,vlnt=12,vla=12,vc=12,vcs=12,harp=0,glock=12,tub=12,chime=12,bass=-12,basss=-12,gtr=0,gtc=0)
_I={}
TUNE={}
def inst(k):
    if k not in _I:
        d,p=defs()[k]; _I[k]=Inst(d,p,up=UP[k])
        if k in('harp',): _I[k].z.pop(101,None)
        if k not in('glock','tub','basss'):          # put each recording exactly in tune
            for m,L in _I[k].z.items():
                for l in L.values():
                    for f in l:
                        e=pitch(load(f,6))-m
                        TUNE[f]=e if abs(e)<.35 else 0
    return _I[k]
def note(k,m,v):
    s=inst(k); b=min(s.z,key=lambda a:(abs(a-m),a)); L=sorted(s.z[b]); l=s.z[b][L[min(len(L)-1,int(v*len(L)))]]
    s.rr+=1; p=l[s.rr%len(l)]
    if (p,m) not in s.c:
        x=shift(load(p,s.sec),m-b-TUNE.get(p,0)); s.c[(p,m)]=x/(np.sqrt((x[:SR//2]**2).mean())+1e-9)*.1
    return s.c[(p,m)]
class Song:
    def __init__(s,bpm,bars,seed=1):
        s.bpm=bpm; s.beat=60/bpm; s.bars=bars; s.n=int(round(bars*4*s.beat*SR)); s.t={}; s.r=np.random.default_rng(seed); s.log=[]
    def bus(s,name):
        if name not in s.t: s.t[name]=np.zeros((s.n,2),np.float32)
        return s.t[name]
    def put(s,name,x,beat,g=1,pan=0,early=0,human=.004):
        b=s.bus(name); i=int(round((beat*s.beat-early+s.r.normal(0,human))*SR))%s.n
        x=x*g*np.array([min(1,1-pan),min(1,1+pan)],np.float32)
        while len(x):
            k=min(len(x),s.n-i); b[i:i+k]+=x[:k]; x=x[k:]; i=0
        s.log.append((beat%(s.bars*4),name))
    def play(s,name,k,seq,g=1,pan=0,start=0,tr=0,rel=.12,early=0,v=.8,leg=1.0,human=.004,att=0,vib=0):
        """seq: [(pitch or list or None, beats, [accent])]"""
        t=start
        for e in seq:
            p,d=e[0],e[1]; a=e[2] if len(e)>2 else 1
            if p is not None:
                for j,q in enumerate(p if isinstance(p,(list,tuple)) else [p]):
                    m=(midi(q) if isinstance(q,str) else q)+tr; vv=min(.999,max(.05,v*a+s.r.normal(0,.04)))
                    x=note(k,m,vv).copy(); n=int(d*leg*s.beat*SR); r=int(rel*SR)
                    if vib and d*s.beat>.3:
                        tt=np.arange(len(x)-900); dep=np.clip((tt/SR-.18)/.25,0,1)*vib
                        pos=tt+dep*SR*.0009*(1+np.sin(2*np.pi*5.6*tt/SR-np.pi/2)); i=pos.astype(int); f=(pos-i)[:,None]; x=(x[i]*(1-f)+x[i+1]*f).astype(np.float32)
                    x=x[:n+r]
                    if len(x)>n: x[n:]*=(np.cos(np.linspace(0,np.pi,len(x)-n))[:,None]*.5+.5)
                    if att: aa=min(len(x),int(att*SR)); x[:aa]*=np.sin(np.linspace(0,np.pi/2,aa))[:,None]
                    s.put(name,x,t,g*(.35+.65*vv)*(a if a<1 else a**.5),pan,early,human)
            t+=d
        return t
    def hit(s,name,h,beat,v=.8,g=1,pan=0,tune=0,cut=None,human=.003):
        x=h.hit(min(.999,max(.02,v+s.r.normal(0,.04))),tune)
        if cut: 
            n=int(cut*SR); x=x[:n].copy(); r=min(n,int(.05*SR)); x[-r:]*=np.linspace(1,0,r)[:,None]
        s.put(name,x,beat,g*(.25+.75*v),pan,0,human)
    def pat(s,name,h,line,bars,v=.8,g=1,pan=0,**k):
        """a drum line: 16 steps a bar, x X o . """
        L=line.replace(' ','').replace('|','')
        for b in bars:
            for i in range(16):
                c=L[(i+16*((b-bars[0])%(len(L)//16)))%len(L)]
                if c in 'xXo': s.hit(name,h,b*4+i/4,{'x':v,'X':min(.99,v*1.2),'o':v*.5}[c],g,pan,**k)
def eq(x,pts):
    """pts: (Hz, dB) joined on a log scale; circular, so a loop stays a loop"""
    n=len(x); f=np.fft.rfftfreq(n,1/SR); f[0]=1; p=sorted(pts)
    g=10**(np.interp(np.log2(f),[np.log2(a) for a,_ in p],[b for _,b in p])/20)
    return np.fft.irfft(np.fft.rfft(x,axis=0)*g[:,None],n,axis=0).astype(np.float32)
def amp(x,drive,cab,tight=120):
    """a guitar amplifier: strings in, squared-off and voiced by a speaker out"""
    n=len(x); y=eq(x,[(40,-40),(tight,-6),(300,0),(1200,4),(3000,3),(8000,-6),(16000,-20)]).mean(1)
    Y=np.fft.rfft(y); O=4; Z=np.zeros(n*O//2+1,complex); Z[:len(Y)]=Y; y=np.fft.irfft(Z,n*O)*O*drive
    y=np.tanh(y+.18)-np.tanh(.18); y=np.tanh(y*1.6)
    Y=np.fft.rfft(y)[:n//2+1]/O; y=np.fft.irfft(Y,n)
    return eq(np.stack([y,y],1),cab)
CAB=[(40,-40),(75,-8),(120,1),(250,0),(500,-3),(900,0),(2200,5),(3400,4),(4800,-4),(6500,-18),(9000,-40),(20000,-70)]
def env(x,ms):
    """circular smoothed level"""
    k=int(ms*SR/1000); p=(x**2).max(1); n=len(p); e=np.concatenate([p[-k:],p]); c=np.cumsum(np.insert(e,0,0.)); return np.sqrt(np.maximum(0,(c[k:]-c[:-k])[:n]/k))
def comp(x,thr,ratio,ms=30,look=None):
    e=env(x,ms); e=np.roll(e,-(int(ms*SR/2000))); db=20*np.log10(e+1e-9); over=np.maximum(0,db-thr); return (x*10**(-over*(1-1/ratio)/20)[:,None]).astype(np.float32)
def room(n,sec,bright=6000,seed=3,pre=.012):
    r=np.random.default_rng(seed); m=min(n,int(sec*1.3*SR)); t=np.arange(m)/SR; h=np.zeros((n,2)); h[:m]=r.normal(0,1,(m,2))*np.exp(-6.9*t/sec)[:,None]
    h[:int(.02*SR)]*=np.linspace(0,1,int(.02*SR))[:,None]; h=np.roll(h,int(pre*SR),0)
    f=np.fft.rfftfreq(n,1/SR); H=np.fft.rfft(h,axis=0)*(1/(1+(f/bright)**2)*(f**2/(f**2+250**2)))[:,None]; return H/np.sqrt((np.abs(H)**2).mean())
def verb(x,H): return np.fft.irfft(np.fft.rfft(x,axis=0)*H,len(x),axis=0).astype(np.float32)
def limit(x,ceil=.89,ms=4):
    p=np.abs(x).max(1); k=int(ms*SR/1000); w=p.copy(); 
    # biggest peak nearby, then smoothed
    from numpy.lib.stride_tricks import sliding_window_view as sw
    pad=np.concatenate([p[-k:],p,p[:k]]); w=np.empty(len(p)); 
    m=pad
    s=1
    while s<2*k: m=np.maximum(m[:-s] if len(m)>s else m,m[s:]); s*=2; 
    w=m[:len(p)] if len(m)>=len(p) else np.pad(m,(0,len(p)-len(m)),mode='edge')
    g=np.minimum(1,ceil/(w+1e-9)); q=int(.012*SR); gg=np.concatenate([g[-q:],g,g[:q]]); c=np.cumsum(np.insert(gg,0,0.)); g=(c[2*q:]-c[:-2*q])[:len(p)]/(2*q)
    return np.clip(x*g[:,None],-ceil,ceil)
def lufs(x):
    p=TMP+f'level-{os.getpid()}.wav'; wav(x,p); o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-filter_complex','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',o)[-1]),float(re.findall(r'LRA:\s+(-?[\d.]+) LU',o)[-1])
def wav(x,p):
    w=wave.open(p,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close()
def level(s,mix,H,target,ride=None):
    """ride: [(bar, dB)], the hand on the fader from section to section"""
    def fader(x):
        if not ride: return x
        g=np.zeros(s.n); bar=240/s.bpm*SR
        for i,(b,d) in enumerate(ride): g[int(b*bar):]=d
        k=int(.12*SR); e=np.concatenate([g[-k:],g,g[:k]]); c=np.cumsum(np.insert(e,0,0.)); g=(c[2*k:]-c[:-2*k])[:s.n]/(2*k); return (x*10**(g/20)[:,None]).astype(np.float32)
    """mix: {bus:(dB, reverb send dB, eq or None)}; every bus is first set to the same loudness while it sounds"""
    out=np.zeros((s.n,2),np.float32); send=np.zeros((s.n,2),np.float32); s.stems={}
    for k,x in s.t.items():
        g,r,q=mix[k]; 
        if q: x=eq(x,q)
        e=env(x,400); act=e[e>e.max()*.1]; x=x/(np.sqrt((act**2).mean())+1e-9)*.1*10**(g/20)
        s.stems[k]=x; out+=x; send+=x*10**(r/20)
    out=out+verb(send,H)
    out=eq(out,[(25,-40),(45,-3),(70,0),(20000,0)])
    out=out/np.sqrt((out**2).mean())*.12
    out=comp(out,-17,2.2,60)
    out=fader(out)
    for _ in range(4):
        l=lufs(out)[0]; out=out*10**((target-l)/20); out=limit(np.tanh(out*.9)/.9 if _==0 else out)
    return out
KICK=lambda:Hits(G(D+'kick_24/kick/kick/*.flac')); SNARE=lambda:Hits(G(D+'snare_14/center/top/*.flac')); RIM=lambda:Hits(G(D+'snare_14/rimshot/top/*.flac'))
HH=lambda:Hits(G(D+'hihat_14/tc/cl/*.flac')); HO=lambda:Hits(G(D+'hihat_14/open/oh/*.flac')); CR=lambda:Hits(G(D+'crash_17/cr/oh/*.flac'),sec=5); RD=lambda:Hits(G(D+'ride_22/rd/oh/*.flac'),sec=3)
T1=lambda:Hits(G(D+'tom_14/center/cl/*.flac')); T2=lambda:Hits(G(D+'tom_15/center/cl/*.flac')); T3=lambda:Hits(G(D+'tom_18/center/cl/*.flac'))
CLAP=lambda:Hits(G(I+'Claps/Clap_rr*.wav'),layer='zzz'); SOLOCLAP=lambda:Hits(G(I+'Claps/SoloClap_vl4*.wav')+G(I+'Claps/SoloClap_vl3*.wav'),layer='zzz')
BD=lambda:Hits(G(M+'Bass Drum 1/*.wav'),layer=r'_v(\d)_'); TAMB=lambda:Hits(G(I+'Tambourine 1/Tamb1_Hit*.wav'),layer='zzz'); TSH=lambda:Hits(G(I+'Tambourine 1/Tamb1_Shake*.wav'),layer='zzz')
CRESC=lambda:Hits(G(I+'Suspended Cymbal 1/susCymb1_cresc_2s*.wav'),layer='zzz',sec=4); CLASH=lambda:Hits([V+'VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_ff_loose.wav'],layer='zzz',sec=5)
SN2=lambda:Hits(G(M+'Snare Drum, Modern 1/Snare2_HitSN*.wav'),layer=r'_v(\d)_'); TRI=lambda:Hits(G(V+'Percussion/Triangle3-Hit_v2*'),layer='zzz')
TIMP={}
def timp(s,name,m,beat,v=.8,g=1):
    if not TIMP:
        for i in range(1,6):
            f=G(V+f'Percussion/Timpani/Timpani{i}_Hit_v3_rr1*')[0]; x=load(f,3); a=x.mean(1)[2000:2000+65536]*np.hanning(65536); F=np.abs(np.fft.rfft(a,1<<18)); fr=np.fft.rfftfreq(1<<18,1/SR); k=(fr>60)&(fr<240); TIMP[69+12*np.log2(fr[k][np.argmax(F[k])]/440)]=f
    b=min(TIMP,key=lambda a:abs(a-m)); x=shift(load(TIMP[b],3),m-b); s.put(name,x/np.abs(x).max()*.5,beat,g*v)
def synth(s,name,seq,start,step=.25,g=1,wave='saw',dec=.16,cut=(400,5200),pan=0,det=.08):
    for i,m in enumerate(seq):
        if m is None: continue
        f=440*2**((m-69)/12); n=int((dec*3+.02)*SR); t=np.arange(n)/SR; y=np.zeros((n,2))
        for c,d in enumerate((-det,det)):
            for h in range(1,int(12000/f)+1):
                fh=f*2**(d/12)*h; am=(1/h if wave=='saw' else (1/h if h%2 else 0)); lp=1/(1+(fh/cut[1])**2)+0*t; y[:,c]+=am*lp*np.exp(-t*(1+h*.12)/dec)*np.sin(2*np.pi*fh*t+h)
        y[:60]*=np.linspace(0,1,60)[:,None]; s.put(name,(y*.1).astype(np.float32),start+i*step,g*(1 if i%4==0 else .8),pan*(1 if i%2 else -1),human=.001)

_A={}
def aah(m,sec,seed=0,n=9):
    """a made-up choir singing "aah": nine singers, each a little off the others, through the shape of a mouth"""
    key=(m,round(sec,2),seed)
    if key in _A: return _A[key]
    r=np.random.default_rng(m*7+seed); N=int(sec*SR); t=np.arange(N)/SR; y=np.zeros((N,2)); male=m<62
    F=np.array([640,1050,2450,2900,3500] if male else [780,1220,2850,3500,4200],float); A=np.array([1,.55,.16,.14,.08]); W=np.array([90,110,170,200,250],float)
    for v in range(n):
        f0=440*2**((m-69+r.normal(0,.09))/12); w=np.cumsum(r.normal(0,1,N//512+2)); w=np.interp(t*SR/512,np.arange(len(w)),w-np.linspace(0,w[-1],len(w)))*.012
        vib=np.clip((t-r.uniform(.15,.5))/.5,0,1)*r.uniform(.12,.28)*np.sin(2*np.pi*r.uniform(5,6)*t+r.uniform(0,6)); ph=np.cumsum(f0*2**((w+vib)/12))/SR*2*np.pi
        ff=F*r.uniform(.93,1.07); pan=r.uniform(-.8,.8); on=np.clip((t-r.uniform(0,.05))/r.uniform(.12,.25),0,1); am=1+.08*np.sin(2*np.pi*r.uniform(.5,2)*t+v); z=np.zeros(N)
        for h in range(1,int(5200/f0)+1):
            a=(h**-1.0)*(A/(1+((h*f0-ff)/W)**2)).sum()+.012/h; z+=a*np.sin(h*ph+r.uniform(0,6))
        z*=on*am; y[:,0]+=z*(1-pan)/2; y[:,1]+=z*(1+pan)/2
    b=r.normal(0,1,N); B=np.fft.rfft(b); f=np.fft.rfftfreq(N,1/SR); b=np.fft.irfft(B*(f>1500)*(f<6000),N); y+=(b*np.abs(y).std()*.02)[:,None]
    y=y/(np.sqrt((y**2).mean())+1e-9)*.1; _A[key]=y.astype(np.float32); return _A[key]
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx')
def loopfile(name,x,rate='80k'):
    """.2 s of itself in front and .3 s behind, so where a browser starts reading makes no gap"""
    n=len(x); y=np.concatenate([x[n-int(.2*SR):],x,x[:int(.3*SR)]]); p=TMP+name+'.wav'; wav(y,p)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a',rate,'-map_metadata','-1',f'{OUT}/{name}.mp3'],check=True)
def make(parts):
    """parts: {file name: the function that plays it}"""
    for k,f in parts.items():
        if len(sys.argv)>1 and k not in sys.argv[1:]: continue
        s,x=f(); loopfile(k,x); print(k,s.bpm,'a minute,',s.n/SR,'s; loudness, peak, range:',lufs(x),flush=True)
