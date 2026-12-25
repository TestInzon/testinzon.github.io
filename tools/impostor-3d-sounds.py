# impostor-3d-sounds.py: the places' own sounds for Impostor's 3D film (assets/sfx/i3-*.mp3). python3 tools/impostor-3d-sounds.py
# Every sound here is made from sums of waves and noise, so it is ours and clear for a public repo.
import numpy as np, subprocess, os, sys, json
SR=44100; rng=np.random.default_rng(13); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sfx'); os.makedirs(OUT,exist_ok=True)
T=lambda d: np.arange(int(d*SR))/SR
def noise(n): return rng.standard_normal(n)
def filt(x,lo=None,hi=None,soft=1.0):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones_like(f)
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**(4*soft))
    if hi: g*=1/np.sqrt(1+(f/hi)**(4*soft))
    return np.fft.irfft(X*g,len(x))
def env(t,a,d): return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)
def st(x,p=0.0): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)
def verb(x,d=1.6,wet=.3,hi=4200):
    n=int(d*SR); ir=np.stack([filt(noise(n),180,hi)*np.exp(-T(d)/(d/5)) for _ in range(2)],1); ir/=np.sqrt((ir**2).sum(0)); L=len(x)+n; Y=np.fft.irfft(np.fft.rfft(x,L,axis=0)*np.fft.rfft(ir,L,axis=0),L,axis=0); o=np.zeros((L,2)); o[:len(x)]+=x; return o+Y*wet
def loopify(x,f=2.0):
    n=int(f*SR); r=np.linspace(0,1,n)[:,None]; y=x[:-n].copy(); y[:n]=y[:n]*np.sqrt(r)+x[-n:]*np.sqrt(1-r); return y
def tone(f,d,a=.005,dec=.3,h=(1,.3,.12)): t=T(d); return sum(k*np.sin(2*np.pi*f*(i+1)*t) for i,k in enumerate(h))*env(t,a,dec)
def put(b,x,at,g=1.0):
    i=int(at*SR); x=x[:max(0,len(b)-i)]; b[i:i+len(x)]+=x*g
def save(n,x,peak=.8,br='96k'):
    x=x/np.abs(x).max()*peak; k=min(300,len(x)//4)
    if n.startswith('bed'): m=int(.4*SR); x=np.concatenate([x[-int(.2*SR):],x,x[:m]]); br='64k'   # a loop carries a margin of itself at both ends (sfx.js reads 0.2 s in)
    else: x[-k:]*=np.linspace(1,0,k)[:,None]
    raw=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,f'{OUT}/i3-{n}.mp3'],input=raw,check=True)
D=22; n=int((D+2)*SR); t=np.arange(n)/SR
# --- beds
rain=np.stack([filt(noise(n),500,5200)*.5+filt(noise(n),90,420)*1.1 for _ in range(2)],1)*(1+.18*np.sin(2*np.pi*t/7.3))[:,None]
for i in range(260): # drops on the sill
    put(rain,st(filt(noise(900),1400,7000)*np.exp(-np.arange(900)/120)*rng.uniform(.4,1.6),rng.uniform(-.8,.8)),rng.uniform(0,D+1.8))
fire=np.zeros((n,2)); fire+=st(filt(noise(n),60,300),.55)*.35
for i in range(150): put(fire,st(filt(noise(500),900,8000)*np.exp(-np.arange(500)/rng.uniform(15,80))*rng.uniform(.3,2.2),.55),rng.uniform(0,D+1.8))
hum=st((np.sin(2*np.pi*55*t)+.4*np.sin(2*np.pi*82.4*t))*.05*(1+.3*np.sin(2*np.pi*t/11)))
save('bed-study',loopify(rain*.30+fire*.5+hum*1.2),.55)
wind=np.stack([filt(noise(n),110,620,.6) for _ in range(2)],1)*(1+.5*np.sin(2*np.pi*t/8.1+1)*np.sin(2*np.pi*t/3.7))[:,None]
cr=np.zeros((n,2))
for f0,p,per,ph in((4300,-.6,.62,0),(4650,.5,.71,.2),(3900,.1,1.13,.5)):
    k=0.0
    while k<D+1.5:
        for j in range(4): put(cr,st(np.sin(2*np.pi*f0*T(.035))*np.hanning(int(.035*SR)),p),k+ph+j*.052,.5)
        k+=per*rng.uniform(.9,1.25)
leaves=np.stack([filt(noise(n),2200,7000) for _ in range(2)],1)*np.clip(np.sin(2*np.pi*t/8.1+1),0,1)[:,None]**2
save('bed-village',loopify(wind*.5+cr*.16+leaves*.10+fire*.0),.42)
# --- one-shots that live in each place
def thunder(): d=4.5; x=filt(noise(int(d*SR)),28,150); tt=T(d); return verb(st(x*env(tt,.25,1.1)*(1+.6*np.sin(2*np.pi*2.3*tt)),-.3),2.5,.5,900)
save('thunder',thunder(),.6)
tk=st(filt(noise(1400),1800,6500)*np.exp(-np.arange(1400)/90),-.45); tick=np.zeros((int(2.0*SR),2)); put(tick,tk,0); put(tick,st(filt(noise(1400),1200,4300)*np.exp(-np.arange(1400)/110),-.45),1.0,.8); save('tick',verb(tick,.5,.15),.32)
tt=T(3.2); wh=sum(np.sin(2*np.pi*f*tt+.05*np.sin(2*np.pi*5*tt)) for f in(311,370,466))*np.minimum(tt/.35,1)*np.minimum((3.2-tt)/.9,1)*np.where((tt>1.0)&(tt<1.2),.25,1); save('train',verb(st(filt(wh,200,1300),.6),3,1.4,1500),.32)
def owl(): x=np.zeros((int(2.4*SR),2)); 
o=np.zeros((int(2.4*SR),2))
for at,d,f in((0,.22,392),(.42,.16,392),(.62,.16,400),(.9,.65,380)): q=T(d); put(o,st(np.sin(2*np.pi*(f-22*q/d)*q)*np.hanning(len(q))+.1*filt(noise(len(q)),300,900)*np.hanning(len(q)),.65),at)
save('owl',verb(o,2.2,.55,1800),.45)
def bellt(f,d=4.5): q=T(d); return sum(a*np.sin(2*np.pi*f*r*q)*np.exp(-q/(d/e)) for r,a,e in((.5,.5,2.6),(1,1,3.6),(1.19,.5,4.5),(1.5,.35,5),(2,.45,6),(2.74,.2,9),(3.76,.12,12)))*np.minimum(q/.004,1)
b=np.zeros((int(7*SR),2)); put(b,st(bellt(262),-.3),0); put(b,st(bellt(262),-.3),2.0,.85); save('bell',verb(filt(b[:,0],80,2600)[:,None]*np.array([[.8,.6]]),3,.5,1800),.4)
w=np.zeros((int(2.6*SR),2))
for i in range(22): put(w,st(filt(noise(1900),350,2600)*np.hanning(1900),-.7+i*.065),.05+i*.105+rng.uniform(-.01,.01),np.sin((i+1)/23*np.pi))
save('wings',verb(w,.9,.25),.32)
ch=np.zeros((int(1.1*SR),2))
for at,f in((0,2500),(.17,2900),(.31,2650),(.6,3100)): q=T(.09); put(ch,st(np.sin(2*np.pi*(f*q+900*np.sin(2*np.pi*11*q)/70))*np.hanning(len(q)),-.5),at)
save('bird',verb(ch,1.4,.4),.25)
# --- the film
def woosh(d=.5,lo=300,hi=3800): q=T(d); x=filt(noise(len(q)),lo,hi)*np.sin(np.pi*(q/d)**.7)**2; return np.stack([x*np.linspace(1,.35,len(q)),x*np.linspace(.35,1,len(q))],1)
save('whip',woosh(.36),.5); save('push',woosh(1.3,120,900),.3)
c=np.zeros((int(.35*SR),2)); put(c,st(filt(noise(6000),1500,8000)*np.hanning(6000)**1.5),0); put(c,st(filt(noise(1500),200,1500)*np.exp(-np.arange(1500)/200)),.12,1.6); save('card',c,.4)
pn=np.zeros((int(4.0*SR),2))
for v in range(7):
    k=rng.uniform(0,.2)
    while k<3.75:
        l=int(rng.uniform(.05,.13)*SR); put(pn,st(filt(noise(l),1900,6000)*np.hanning(l)*rng.uniform(.4,1),rng.uniform(-.8,.8)),k); k+=rng.uniform(.09,.32)
save('pencils',verb(pn,.5,.12),.26)
def pluck(f,d=1.2): # low stalking string, pizzicato
    N=int(SR/f); buf=filt(noise(N*4),60,2600)[:N]; y=np.zeros(int(d*SR)); 
    for i in range(len(y)):
        y[i]=buf[i%N]; buf[i%N]=.5*(buf[i%N]+buf[(i+1)%N])*.996
    return y/np.abs(y).max()
NT=lambda m: 440*2**((m-69)/12)
P={m:pluck(NT(m)) for m in(38,41,44,45,50,53,56,57)}
s=np.zeros((int(13*SR),2)); bt=.42 # sneaking tune: tip-toe, pause, tip-toe
for bar in range(4):
    for i,(m,g) in enumerate(((38,1),(None,0),(41,.8),(None,0),(44,.9),(45,.7),(None,0),(None,0))):
        if m: put(s,st(P[m],(-.25,.25)[i%2]),bar*8*bt*.955+i*bt*.955,g)
    if bar%2: put(s,st(P[57],.4),(bar*8+6)*bt*.955,.5); put(s,st(P[56],.4),(bar*8+7)*bt*.955,.5)
    for i in range(16): put(s,st(filt(noise(1600),5200,11000)*np.exp(-np.arange(1600)/(240 if i%4==2 else 90)),.3),bar*8*bt*.955+i*bt*.955/2,.10)
save('sneak',verb(s,1.1,.22),.6)
def sting(ms,d=1.9): q=T(d); x=sum(np.sin(2*np.pi*NT(m)*q)+.5*np.sign(np.sin(2*np.pi*NT(m)*q))*.35 for m in ms); return st(filt(x*env(q,.006,.42),60,3000))
for i,ms in enumerate(((50,56),(51,57),(52,58))): save(f'sting{i+1}',verb(sting(ms),1.4,.35),.42)
q=T(.7); save('string',st(filt(noise(len(q)),900,5200)*np.sin(np.pi*q/.7)*.5+np.sin(2*np.pi*(180+500*(q/.7)**2)*q)*.25*np.sin(np.pi*q/.7)),.3)
hb=np.zeros((int(4.4*SR),2)); 
for k in np.cumsum([0,.92,.86,.78,.7]): 
    for o2,g in((0,1),(.2,.7)): qq=T(.32); put(hb,st(np.sin(2*np.pi*(46+34*np.exp(-qq/.03))*qq)*np.exp(-qq/.08)),k+o2,g)
save('heart',hb,.8)
q=T(2.4); r=filt(noise(len(q)),200,6000)*(q/2.4)**3; tn=sum(np.sin(2*np.pi*(f*(1+.5*(q/2.4)**2))*q) for f in(110,116.5,155))*(q/2.4)**2*.25; save('rise',st(r*.5+tn),.5)
q=T(3.2); bm=np.sin(2*np.pi*(38+60*np.exp(-q/.06))*q)*np.exp(-q/.55)*1.6+filt(noise(len(q)),40,2600)*np.exp(-q/.16); br=sum(np.sign(np.sin(2*np.pi*NT(m)*q*(1+.0015*i))) for i,m in enumerate((38,44,50,53,56)))*env(q,.012,.75)*.16; save('reveal',verb(st(bm+filt(br,60,2400)),2.4,.4),.9)
g=np.zeros((int(2.6*SR),2)) # the cheeky answer after the reveal
for i,m in enumerate((57,56,53,50)): put(g,st(P[m]),i*.19,.9)
save('cheeky',verb(g,1,.25),.5)
en=np.zeros((int(4.6*SR),2))
for i,m in enumerate((62,66,69,74,78,81)): put(en,st(tone(NT(m),2.6,.006,.7),-.5+i*.2),i*.095,.5)
for m in(50,57,62,66): put(en,st(tone(NT(m),3.4,.02,1.1,(1,.5,.25,.12))),.6,.55)
for i in range(420): put(en,st(filt(noise(700),900,5000)*np.exp(-np.arange(700)/90),rng.uniform(-.9,.9)),.55+abs(rng.normal(0,.75)),.16)
save('ending',verb(en,1.6,.3),.7)
print(sorted(os.listdir(OUT)))

# --- places and players bumping into each other when a vote is level: soft, round, playful
q=T(.7); bm=np.sin(2*np.pi*(70+90*np.exp(-q*16))*q)*np.exp(-q/.16)+.5*filt(noise(len(q)),200,1400)*np.exp(-q/.05)+.25*np.sin(2*np.pi*392*q)*np.exp(-q/.12); save('boom',verb(st(bm),.6,.15),.6)
