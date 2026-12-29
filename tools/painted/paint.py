"""paint.py OUT.png [size] : the brush strokes all houses share, one picture. Three channels, each a pattern on its own that repeats without a seam:
red: wood (long strokes along it, a few knots), green: plaster and stone (broad strokes every way, over one another), blue: roof tiles and leaves (short strokes down the slope).
.5 is the colour as it is; darker and lighter strokes lie round it. No photograph, no fine noise: every mark is a stroke one could have painted."""
import sys,math,numpy as np
from PIL import Image
S=int(sys.argv[2]) if len(sys.argv)>2 else 1024; rng=np.random.default_rng(13)
def stroke(A,x,y,ang,L,W,val,op,bend=0.,dry=.35):
    """one brush stroke: bristles along it, fuller where it starts, broken where it ends"""
    r=int(L/2+W+3); g=np.arange(-r,r+1); X,Y=np.meshgrid(g,g); c,s=math.cos(ang),math.sin(ang); u=X*c+Y*s; v=-X*s+Y*c-bend*(X*c+Y*s)**2/max(L,1); t=u/L+.5; w=W/2*(1-.25*np.clip(t,0,1)**2); m=np.clip((w-np.abs(v))/1.6,0,1)*np.clip(t*L/3,0,1)*np.clip((1-t)*L/7,0,1)
    if m.max()<=0: return
    b=rng.random(int(W)+6); q=np.clip(v+W/2+2,0,len(b)-1.01); i=q.astype(int); f=q-i; br=b[i]*(1-f)+b[np.minimum(i+1,len(b)-1)]*f; m=m*(1-dry*br*np.clip(t*1.6-.2,0,1)); m*=op
    iy=(int(y)+g)%S; ix=(int(x)+g)%S; P=A[np.ix_(iy,ix)]; A[np.ix_(iy,ix)]=P*(1-m)+(val+.05*(br-.5))*m
k=S/1024
wood=np.full((S,S),.5)
for n,L,W,a,op in ((520,420,46,.10,.85),(900,300,22,.13,.75),(900,240,10,.16,.7),(500,190,5,.20,.75)):
    for _ in range(n): stroke(wood,rng.random()*S,rng.random()*S,rng.normal(0,.025),L*k*(.6+.8*rng.random()),max(2.5,W*k*(.6+.8*rng.random())),.5+a*rng.normal(0,.75),op,rng.normal(0,.03),.5)
for _ in range(9): # knots: strokes that go round
    x,y=rng.random()*S,rng.random()*S
    for q in range(4): [stroke(wood,x+math.cos(t)*(10+q*9)*k*1.9,y+math.sin(t)*(5+q*5)*k,math.atan2(math.cos(t)*(5+q*5),-math.sin(t)*(10+q*9)*1.9),34*k,6*k,.34+.07*q,.6,0,.3) for t in np.linspace(0,2*math.pi,9)[:-1]]
pl=np.full((S,S),.5)
for n,L,W,a,op in ((420,230,120,.07,.7),(700,170,64,.09,.6),(700,120,34,.10,.55),(260,90,14,.13,.5)):
    for _ in range(n): x,y=rng.random()*S,rng.random()*S; an=1.1*math.sin(x/S*2*math.pi)+1.3*math.cos(y/S*2*math.pi)+rng.normal(0,.45); stroke(pl,x,y,an,L*k*(.6+.8*rng.random()),max(3,W*k*(.6+.8*rng.random())),.5+a*rng.normal(0,.75),op,rng.normal(0,.25),.45)
ti=np.full((S,S),.5)
for n,L,W,a,op in ((600,220,80,.10,.8),(1200,150,36,.13,.7),(1200,110,16,.16,.65),(500,80,7,.20,.6)):
    for _ in range(n): stroke(ti,rng.random()*S,rng.random()*S,math.pi/2+rng.normal(0,.16),L*k*(.6+.8*rng.random()),max(2.5,W*k*(.6+.8*rng.random())),.5+a*rng.normal(0,.75),op,rng.normal(0,.12),.5)
o=[]
for A in (wood,pl,ti): A=A-A.mean(); o.append(np.clip(.5+A/(A.std()*7.0),0,1))
Image.fromarray((np.stack(o,2)*255).astype(np.uint8)).save(sys.argv[1]); print('painted',S)
