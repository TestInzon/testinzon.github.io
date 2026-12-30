"""square.py OUTDIR [samples] [look] : the village square to meet in (square.html). A place of its own, wide and open: a large round
square with a fountain, houses round its south like a horseshoe, and to the north nothing but the view: stairs down to a park, a river
with a bridge and a jetty, a mill, fields, a castle and the mountains. Houses, trees and all other things are village.py's.
The owner, 28 Dec 2026: "really nice and wide and expansive. But doesn't overload weaker computers. All at once". So it is three files:
  square       the square itself and the bare land to the horizon: what the first picture needs
  square-park  what stands in the park and along the streets       square-far  farms, woods and hedges beyond
The last two only add things, nothing is swapped, so they can fade in whenever they come (square3d.js).
Where one can walk, and how high the ground is there, stands in the head of the first file (walk)."""
import re,base64,json
import village
import stream
from village import *
HERE=os.path.dirname(os.path.abspath(__file__)); ST='#d3c8c6'; DK='#b5a9a8'; GOLD='#ffbf2e'; WATER=-6.3; RIM=-4.6; EDGE=112.; PLAZA=17.6; W=village.W
# ---------- the lie of the land ----------
def river(x): x=np.asarray(x,float); return -63+7*np.sin(x/38+.4)+3*np.sin(x/15)
def open_(x,z,r): return smooth(.52,.70,-z/np.maximum(r,1e-6)) # 1 where the square opens to the north
STAIR=(6.4,-17.4,-26.2,-2.6) # half its width, from, to, how deep
# the harbour on the river's south bank, east of the jetty: its middle at the edge of the quay, how it is turned; along the quay u (east), v back onto the land. The quay is 27 m long and 2.6 deep, a level yard lies behind it.
# What stands there is painted (tools/painted/harbour.py), what lies there are the rental boats (BERTHS in square-water.js)
HX,HZ,HQ=57.,-48.3,.2269; QUAY=WATER+.62
def hb(u,v): return HX+u*math.cos(HQ)+v*math.sin(HQ),HZ-u*math.sin(HQ)+v*math.cos(HQ)
def hbuv(x,z): x,z=np.asarray(x,float)-HX,np.asarray(z,float)-HZ; return x*math.cos(HQ)-z*math.sin(HQ),x*math.sin(HQ)+z*math.cos(HQ)
def ground(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); r=np.hypot(x,z); o=open_(x,z,r)
    h=o*(-2.6*smooth(18.3,19.2,r)-2.8*smooth(26,50,r))-(1-o)*2.6*smooth(24,52,r)
    k=smooth(STAIR[0]+.8,STAIR[0]+.1,np.abs(x))*(z<0); ramp=STAIR[3]*np.clip((STAIR[1]-z)/(STAIR[1]-STAIR[2]),0,1)-2.8*smooth(27,50,r); h=h*(1-k)+ramp*k*(r>PLAZA-1) 
    h=h+.45*noise(x/9,z/9)*smooth(27,40,r)*(1-smooth(70,120,r))+4.0*noise(x/47+3,z/47)*smooth(66,130,r)
    h=h+smooth(48,120,z)*7+smooth(72,120,np.abs(x))*4
    h=h+9*np.exp(-((x+50)**2+(z+40)**2)/210)+13*np.exp(-((x-30)**2+(z+90)**2)/240)
    k=np.exp(-((z-river(x))/11.5)**4)*smooth(28,40,r)*(1-smooth(84,101,r)); h=h*(1-k)+(-8.6)*k; k=smooth(82,EDGE-4,r); h=h*(1-k)+(RIM+.5*noise(x/9,z/9))*k
    k=np.exp(-((z-river(x))/11.5)**4)*smooth(56,68,x); h=h*(1-k)+(-8.6)*k
    u,v=hbuv(x,z); k=smooth(-17.5,-13.7,u)*smooth(22.5,18.6,u)*smooth(11.5,7.2,v)*smooth(.9,2.3,v); return h*(1-k)+(QUAY-.05)*k # the yard; in the east it runs on to the sea (tools/world/homeland.py, mouth): the owner, 30 Dec 2026, "Add more boats near the village square? As if going out exploring!"
village.ground=ground; village.FOOT=1.6
ROADS=[[(0,-26),(1.5,-33),(5.5,-42),(8.6,-49),(9.4,-60),(9.8,-76),(12,-86),(20,-90),(27,-86)],[(18,-3),(25,-4.6),(35,-7),(50,-4),(82,-12),(112,-8)],[(-18,-3),(-26,-5),(-38,-9),(-52,-13),(-82,-6),(-112,-14)],[(0,18),(1,27),(4,39),(2,57),(10,86),(4,112)],
       [(8.0,-47),(-4,-47.5),(-16,-46),(-28,-41),(-40,-34),(-47,-33)],[(8.4,-47.5),(18,-48),(30,-44),(40,-34),(46,-20),(44,-6.5)],
       [(43.9,-27.6),(47,-35),(51.2,-40.6),hb(-3.4,3.6)],[hb(-12.6,4.6),hb(-6,4.5),hb(0,4.7),hb(6,4.5),hb(13.9,4.7)]] # to the harbour, and along its yard
RC=[curve(r) for r in ROADS]; ROADPTS=np.concatenate(RC)
def offroad(x,z): return np.min(np.hypot(ROADPTS[:,0]-x,ROADPTS[:,1]-z))
# the spots of the twelve trees that will grow along the river (friends-together/tree/RIVER.md): kept free
TREES12=[(0,-11.4),(34,-13),(36,-27),(24,-37),(10,-24),(10,-39),(-5,-42),(-10,-28),(-24,-26),(-38,-30),(-30,-48),(-44,-52)]
DOORS_=[]; DISCS=[]; SOLID=[] # DISCS: flat paved rounds a house stands on, (x,z,r,top); what nobody walks through: ('c',x,z,r) or ('r',x,z,ry,half width,half depth)
def gy(x,z): return float(ground(x,z))
# ---------- what only this place has ----------
from logo13 import dove
def fountain(): # its shape alone, for shade and for whoever walks there: what one sees is tools/painted/village.py, fountain(); the water is the game's own, it moves
    pc=Piece(); n=40; pc.add(lathe([(2.72,-.05),(2.72,.12),(2.66,.14),(1.9,.16)],n),DK,var=0); pc.add(lathe([(1.93,.0),(1.93,.66),(2.10,.70),(2.12,.78),(2.10,.85),(2.02,.90),(1.68,.90),(1.60,.84),(1.60,.30),(0,.28)],n),ST,var=0)
    pc.add(lathe([(.62,.28),(.60,.42),(.36,.54),(.22,.70),(.19,1.05),(.21,1.30),(.34,1.42),(.40,1.46)],18),ST,var=0); pc.add(lathe([(.10,1.36),(.55,1.46),(.92,1.64),(1.06,1.80),(1.06,1.88),(.98,1.91),(.90,1.86),(.55,1.72),(0,1.70)],32),ST,var=0)
    pc.add(lathe([(.27,1.70),(.24,1.80),(.165,1.90),(.165,2.02),(.25,2.10),(.44,2.20),(.58,2.32),(.60,2.40),(.565,2.44),(0,2.44)],24),ST,var=0)
    for Q in dove():
        for s in (1,-1): pc.add(slab(Q if s>0 else [(-a,b) for a,b in Q][::-1],.13,.018),GOLD,M((0,2.42,0),(0,0 if s>0 else PI,0),(1.12,1.12,1.12)),var=0)
    return pc
def post(h=1.05): pc=Piece(); pc.add(box(.46,.16,.46,.04),DK,M((0,.06,0))); pc.add(box(.34,h,.34,.04),ST,M((0,h/2,0))); pc.add(box(.48,.13,.48,.04),'#e2d9d6',M((0,h+.02,0))); return pc
def rail(p,q,yp,yq,n=None): # a stone balustrade from p to q
    pc=Piece(); p,q=np.array(p,float),np.array(q,float); L=np.hypot(*(q-p)); ry=-math.atan2(q[1]-p[1],q[0]-p[0]); n=n or max(1,int(L/.42)); sl=math.atan2(yq-yp,L); mid=(p+q)/2; hyp=math.hypot(L,yq-yp)
    pc.add(box(hyp,.14,.34,.03),'#e2d9d6',M((mid[0],(yp+yq)/2+.92,mid[1]),(0,ry,0)) @ M((0,0,0),(0,0,sl))); pc.add(box(hyp,.16,.30,.03),DK,M((mid[0],(yp+yq)/2+.10,mid[1]),(0,ry,0)) @ M((0,0,0),(0,0,sl)))
    for k in range(n):
        t=(k+.5)/n; c=p+(q-p)*t; y=yp+(yq-yp)*t; pc.add(lathe([(.075,.14),(.05,.26),(.105,.46),(.06,.72),(.08,.88)],7),ST,M((c[0],y,c[1])),opt=1,var=.05); pc.add(plain(.14,.76,.14),ST,M((c[0],y+.5,c[1]),(0,ry,0)),lo=1,var=.05)
    return pc
def rowboat(c):
    pc=Piece(); n=8; V=[];F=[]
    for i in range(n+1):
        t=i/n*2-1; w=.62*(1-abs(t)**2.6)+.02; y=.16*abs(t)**2.4
        for u in (-1,-.7,0,.7,1): V.append((t*1.7,(.42+y)*abs(u)**1.8+y*.4*(1-abs(u)),u*w))
    for i in range(n):
        for j in range(4): a=i*5+j; F+=[(a,a+1,a+5),(a+1,a+6,a+5)]
    V=np.array(V); F=np.array(F); pc.add((V,F),'#a87a4c'); pc.add((V*[1.04,1,1.06]-[0,.05,0],F[:,::-1]),c); 
    for x in (-.6,.5): pc.add(box(.24,.05,1.0,.015),'#c79a66',M((x,.34,0)))
    for s in (1,-1): pc.add(tube([(-.2,.45,s*.5),(.5,.55,s*1.35)],.028,5),'#d9b27c')
    return pc
def jetty(L=8.5): # out over the water, along -z, its boards at y=0
    pc=Piece()
    for k in range(int(L/.34)): pc.add(box(2.1,.07,.30,.015),['#a27a52','#94704b','#b08660'][k%3],M((0,0,-(k+.5)*.34)),var=.10)
    for k in range(4):
        for s in (1,-1): z=-.4-k*(L-.8)/3; pc.add(cyl(.10,.10,2.9,7),'#6b4c33',M((s*1.0,-2.2,z))); pc.add(ball(.13,7,5),'#e9e2d6',M((s*1.0,.74,z)),opt=1)
    return pc
def pavilion(): # a small round roof on eight pillars, to sit under
    pc=Piece(); pc.add(lathe([(3.0,-.4),(3.0,.10),(2.7,.12),(2.7,.24),(0,.24)],24,(1,2,3)),ST)
    for k in range(8):
        a=(k+.5)/8*TAU; x,z=2.35*math.cos(a),2.35*math.sin(a); pc.add(lathe([(.17,.24),(.13,.36),(.11,2.5),(.17,2.66)],9),'#f4eee8',M((x,0,z)))
    pc.add(ring(2.38,.16,28,6),'#f4eee8',M((0,2.75,0)))
    for j in range(5): f=lambda v:(2.85*(1-v)**.8+.02,2.72+1.55*v); (a,y0),(b,y1)=f(j/5),f((j+1)/5); pc.add(lathe([(a+.05,y0-.05),(b,y1)],20),['#5d7fa8','#54749b'][j%2],var=.04)
    pc.add(lathe([(2.7,2.70),(0,4.15)],20)[0:2] and (lathe([(2.72,2.68),(0,3.95)],20)[0],lathe([(2.72,2.68),(0,3.95)],20)[1][:,::-1]),'#e8dcc8',var=0); pc.add(lathe([(2.5,2.70),(2.92,2.67)],20),'#e8dcc8',var=0); pc.add(ball(.14,8,6),'#e0a93a',M((0,4.36,0)))
    for k in range(5): a=PI*(.62+.19*k)+PI; pc.add(box(.92,.09,.42,.02),'#b98a5c',M((1.75*math.cos(a),.62,1.75*math.sin(a)),(0,-a+HP,0)) @ M((0,0,0),(0,0,0))); pc.add(plain(.10,.36,.30),'#8a5b38',M((1.75*math.cos(a),.42,1.75*math.sin(a)),(0,-a+HP,0)))
    return pc
def bench():
    b=Piece(); [b.add(box(1.7,.06,.17,.02),'#a8703f',M((0,.46,(k-1)*.19))) for k in range(3)]; [b.add(box(1.7,.13,.05,.02),'#a8703f',M((0,.70+k*.2,-.30),(-.15,0,0))) for k in range(2)]; [b.add(box(.09,.95,.09,.02),'#33404a',M((s*.68,.45,-.27),(-.12,0,0))) for s in (1,-1)]; [b.add(box(.08,.44,.08,.02),'#33404a',M((s*.68,.21,.2))) for s in (1,-1)]; return b
def hat(c,b,k=1.): p=Piece(); p.add(lathe([(.30*k,0),(.31*k,.02),(.17*k,.035),(.16*k,.16*k),(.11*k,.21*k),(0,.22*k)],12,(1,)),c,var=0); p.add(lathe([(.178*k,.035),(.172*k,.085)],12),b,var=0); return p
def shop(c1,kind): # a merchant's stall: the village's own, with other goods, larger, and a picture of what is sold over it
    full=stall(c1); pc=Piece()
    for v,f,c,o in full:
        lo,hi=v.min(0),v.max(0)
        if hi[1]<1.6 and lo[1]>.98 or (hi[2]>1.0 and hi[1]<.6 and lo[2]>.9): continue # its fruit and baskets
        pc.append((v,f,c,o))
    pc.add(box(3.1,.05,.86,.015),'#f3e6cf',M((0,1.02,.42)),var=0)
    if kind=='wear':
        for i,(c,b) in enumerate((('#7a4fa0','#ffd35c'),('#2f7a4a','#f3e6cf'),('#d8503c','#ffffff'),('#e2bb6a','#46618c'))): pc.put(hat(c,b,1.05),M((-1.12+i*.74,1.05,.36),(0,i,0))); 
        for i,c in enumerate(('#e0503a','#46a0c8','#f2c84b','#7dbb5a','#c98af0')): pc.add(grid(2,4,lambda u,v,i=i:((u-.5)*.24+(i-2)*.62,2.42-v*.72,-.762+.05*math.sin(v*6+i))),c,var=0); pc.add(grid(2,4,lambda u,v,i=i:((.5-u)*.24+(i-2)*.62,2.42-v*.72,-.76+.05*math.sin(v*6+i))),c,var=0)
        pc.add(tube([(-1.6,2.42,-.78),(1.6,2.42,-.78)],.03,6),'#6b472e')
    if kind=='home':
        for i,c in enumerate(('#d8503c','#46618c','#e0a93a')): pc.add(cyl(.13,.13,.86,12),c,M((-1.30+i*.22,1.18+.0*i,.30),(0,0,0))) if 0 else pc.add(cyl(.12,.12,1.25,12),c,M((1.88+i*.26,.02,.55-.1*i),(.06,0,-.05*i)))
        for i,c in enumerate(('#ff8f4a','#6fc3e8','#c98af0')): pc.add(lathe([(.16,-.01),(.12,.04),(.05,.10),(.05,.30),(.015,.31),(.015,.53)],10),'#8a5b38',M((-1.1+i*.55,1.05,.40))); pc.add(lathe([(0,.30),(.23,.28),(.13,.52),(0,.53)],12,(1,)),c,M((-1.1+i*.55,1.05,.40)),glow=(c,1.6,c,.15),var=0)
        for i in range(2): pc.add(lathe([(.14,0),(.19,.24),(0,.22)],10,(1,)),'#c8744a',M((.55+i*.5,1.05,.42))); pc.add(ball(.21,7,5),['#4d8f4a','#5fa05a'][i],M((.55+i*.5,1.42,.42),(0,0,0),(1,1.15,1)))
        pc.add(ball(.46,12,8),'#e8615f',M((-1.95,.34,.75),(0,0,0),(1,.72,1)),var=0)
    # its sign: a round board on the front of the cloth
    pc.add(cyl(.40,.40,.07,20),'#fff6e2',M((0,2.62,1.36),(HP-.2,0,0)),var=0); pc.add(ring(.41,.035,20,5),'#8a5b38',M((0,2.66,1.41),(HP-.2,0,0)),var=0); q=M((0,2.55,1.43),(-.2,0,0))
    if kind=='wear': pc.put(hat('#7a4fa0','#ffd35c',.85),q @ M((0,-.06,.03),(0,0,0),(1,1.3,.25)))
    else: pc.add(lathe([(.23,.02),(.12,.24),(0,.25)],12),'#ff8f4a',q @ M((0,.02,.03),(0,0,0),(1,1,.25)),var=0); pc.add(plain(.05,.2,.02),'#8a5b38',q @ M((0,-.08,.04)),var=0)
    return pc
def workshop(): # an open hall for whoever sells the vehicles; they themselves are the game's
    pc=Piece(); w,d=8.4,5.0
    for x in (-1,-.33,.33,1):
        for z in (1,-1): pc.add(box(.26,3.1,.26,.04),'#7a5236',M((x*w/2,1.55,z*d/2))); pc.add(box(.5,.3,.5,.05),ST,M((x*w/2,.12,z*d/2)))
    for z in (1,-1): pc.add(box(w+.5,.26,.26,.04),'#6b472e',M((0,3.12,z*d/2)))
    wall(pc,w,3.0,-d/2+.06,0,0,0,6,4,role='#e8d3a8'); g=Piece(); wall(g,w,3.0,d/2-.06,0,0,PI,6,4,role='#d8c295'); pc.put(g); pc.add(box(w-.2,.12,d-.2,.03),'#c2ab8c',M((0,.05,0)))
    rf=Piece(); roofrows(rf,w,d,1.9,6,12,.55,.12,.05,back=2); pc.put(rf,M((0,2.90,0)),dict(roof='#5d7fa8',trim='#5b3d28'))
    for k in (1,-1): V=[(k*w/2,3.2,-d/2),(k*w/2,3.2,d/2),(k*w/2,4.70,0)]; pc.add((V,[(0,1,2) if k<0 else (0,2,1)]),'#e8d3a8',var=0); pc.add((V,[(0,2,1) if k<0 else (0,1,2)]),'#d8c295',var=0)
    for i,x in enumerate((-2.8,0,2.8)): pc.add(lathe([(1.25,0),(1.25,.16),(1.17,.19),(1.02,.19)],28,(1,)),['#f2c84b','#e0503a','#46a0c8'][i],M((x,.10,.1)),var=0); pc.add(lathe([(1.08,.0),(0,.0)],28),'#fff3df',M((x,.300,.1)),var=0)
    return pc
# ---------- the five activities, a house each: one knows them from afar by their shape and colours, those of their covers ----------
BLUE='#3f6fc4'; SILVER='#dfe7f2'; NIGHT_='#474a86'
def book(k=1.,c='#46618c'): # an open book, facing +z
    pc=Piece()
    for s in (1,-1):
        f=lambda u,v,s=s:(s*u*1.0,(v-.5)*1.15+.10*u,.10+.20*math.sin(min(1,u*1.15)*PI)*(1-.25*u)); g=grid(8,3,f); pc.add((g[0]*k,np.concatenate([g[1],g[1][:,::-1]])),'#fffaf0',var=0)
        for q in range(4): pc.add(plain(.62*k,.035*k,.02*k),'#8fa3c4',M((s*.52*k,(.36-.2*q+.05)*k,.31*k),(0,s*.06,s*.10)),var=0,opt=1)
        pc.add(box(1.12*k,1.28*k,.08*k,.02),c,M((s*.54*k,.05*k,.05*k),(0,0,s*.10)),var=0)
    pc.add(box(.14*k,1.24*k,.16*k,.02),'#e0a93a',M((0,0,.06*k)),var=0); return pc
def glassy(k=1.): # a magnifying glass, facing +z
    pc=Piece(); pc.add(ring(.55*k,.10*k,26,8),'#e0a93a',M((0,.25*k,0),(HP,0,0)),var=0); pc.add(cyl(.50*k,.50*k,.04*k,24),'#c9ecfb',M((0,.25*k,0),(HP,0,0)),var=0,glow=('#9fd8f5',1.2,'#c9ecfb',.12)); pc.add(cyl(.10*k,.13*k,.85*k,10),'#7a4a2a',M((.68*k,-.55*k,0),(0,0,.72)),var=0); pc.add(cyl(.12*k,.12*k,.14*k,10),'#e0a93a',M((.45*k,-.27*k,0),(0,0,.72)),var=0); return pc
def horn(k=1.): # a silver trumpet along +y
    return lathe([(.05*k,-1.1*k),(.09*k,-1.08*k),(.05*k,-1.0*k),(.055*k,.3*k),(.10*k,.7*k),(.22*k,.98*k),(.42*k,1.15*k),(.44*k,1.17*k),(.36*k,1.12*k),(.08*k,.8*k),(0,.78*k)],16)
def flagp(c1,c2,h=2.6,n=4): # a chequered flag
    pc=Piece(); pc.add(cyl(.045,.05,h,7),'#8a6644',M((0,h/2,0))); pc.add(ball(.09,8,6),'#e0a93a',M((0,h+.05,0)))
    for i in range(n+1):
        for j in range(n):
            V=[(.05+(i+a)*.27,h-.1-(j+b)*.22,.07*math.sin((i+a)*1.3)) for a,b in ((0,0),(1,0),(1,1),(0,1))]; sw=(0,.0,.28*(i+1)/n); [pc.add((V,F),[c1,c2][(i+j)%2],var=0,sway=(h+1,h,.18*(i+1)/n)) for F in ([(0,2,1),(0,3,2)],[(0,1,2),(0,2,3)])]
    return pc
def steps_(w,d,n,c,h=.15,z=0): pc=Piece(); [pc.add(box(w+(n-1-k)*.6,h,d+(n-1-k)*.55,.03),c,M((0,h*(k+.5),z)),var=.03) for k in range(n)]; return pc
def h_where(): # white and gold, pillars and a pale blue dome
    pc=Piece(); w='#f6f3ec'; g='#e0a93a'; pc.put(steps_(7.0,6.0,3,'#eae5da')); y=.45
    for s,(ww,zz) in enumerate(((6.0,1.6),(4.4,3.0),(6.0,2.2),(4.4,3.0))): q=Piece(); wall(q,ww if s%2==0 else 3.8,3.5,zz,y,0,s*HP,8 if s==0 else 5,5,role=w); pc.put(q,M((0,0,-.4 if s%2==0 else -.7)))
    for x in (-2.7,-1.35,1.35,2.7):
        pc.add(box(.62,.22,.62,.03),w,M((x,y+.11,2.05))); pc.add(lathe([(.24,.2),(.25,.5),(.23,2.0),(.20,3.2),(.27,3.3),(.30,3.42)],14),w,M((x,y,2.05))); pc.add(ring(.23,.045,14,5),g,M((x,y+3.24,2.05)),var=0,opt=1)
    pc.add(box(6.7,.42,5.6,.05),w,M((0,y+3.68,.0))); pc.add(box(6.8,.10,5.7,.03),g,M((0,y+3.90,.0)),var=0)
    V=[(-3.3,y+3.95,2.72),(3.3,y+3.95,2.72),(0,y+5.35,2.72)]; pc.add((V,[(0,1,2)]),'#fbf9f3',var=0); pc.add(([(a,b,2.3) for a,b,_ in V],[(0,2,1)]),w,var=0)
    for s in (1,-1): m=M((s*1.65,y+4.68,2.35),(0,0,-s*math.atan2(1.4,3.3))); pc.add(box(3.75,.18,.95,.03),w,m); pc.add(box(3.8,.06,1.0,.02),g,m @ M((0,.12,0)),var=0)
    pc.add(cyl(1.95,1.95,1.3,28),w,M((0,y+3.9,-.6))); [pc.add(quad(.34,.5,.02),'#26384e',M((0,y+4.35,-.6)) @ M((0,0,0),(0,k*TAU/10,0)) @ M((0,0,1.95)),**GLASS(k)) for k in range(10)]
    pc.add(ring(1.98,.08,28,6),g,M((0,y+4.78,-.6)),var=0)
    for k in range(6): a,b=k/6*HP,(k+1)/6*HP; pc.add(lathe([(1.95*math.cos(a),1.75*math.sin(a)),(max(.02,1.95*math.cos(b)),1.75*math.sin(b))],28),['#a9d6ee','#98cbe8'][k%2],M((0,y+4.80,-.6)),var=.02)
    pc.add(lathe([(.30,0),(.26,.5),(.34,.56),(0,1.05)],12,(1,2)),g,M((0,y+6.5,-.6)),var=0)
    for x in (-2.0,2.0): glassarch(pc,.8,1.9,M((x,y+1.75,1.22)),3); pc.add(lathe([(.30,0),(.36,.42),(0,.40)],10,(1,)),g,M((x*1.02,y,2.6)),var=0); pc.add(ball(.42,9,6),'#5f9a4c',M((x*1.02,y+.72,2.6)))
    return pc
def h_stamp(): # the house is a stamp: a golden seal below, a silver blue block, its handle for a tower
    pc=Piece(); g='#f0b43a'; pc.put(steps_(6.9,5.7,1,'#d3cfd2',.16)); y=.16
    pc.add(box(6.5,.62,5.3,.10),g,M((0,y+.31,0)),var=.02); pc.add(box(6.2,.14,5.0,.04),'#a8741f',M((0,y+.66,0)),var=0)
    for s,(ww,zz) in enumerate(((6.1,2.45),(4.9,3.05),(6.1,2.45),(4.9,3.05))): wall(pc,ww,3.0,zz,y+.6,0,s*HP,8 if s==0 else 5,5,role=SILVER)
    for x in (1,-1):
        for z in (1,-1): pc.add(cyl(.22,.22,3.0,10),BLUE,M((x*3.05,y+.62,z*2.45)))
    pc.add(box(6.6,.30,5.4,.08),BLUE,M((0,y+3.72,0)),var=.02); pc.add(box(6.3,.12,5.1,.04),g,M((0,y+3.93,0)),var=0)
    for j,(a,b,c) in enumerate((((2.5,-.02),(2.36,.34),SILVER),((2.36,.34),(1.55,.95),SILVER),((1.55,.95),(1.02,1.8),SILVER),((1.02,1.8),(.95,2.7),SILVER),((.95,2.7),(1.35,3.3),SILVER),((1.35,3.3),(1.72,4.0),BLUE),((1.72,4.0),(1.70,4.7),BLUE),((1.70,4.7),(1.15,5.35),BLUE),((1.15,5.35),(.02,5.6),BLUE))): pc.add(lathe([a,b],28),c,M((0,y+3.98,0)),var=.01)
    for r,h in ((1.04,1.85),(1.38,3.32),(1.76,4.0)): pc.add(ring(r,.09,28,7),g,M((0,y+3.98+h,0)),var=0)
    for k in range(6): pc.add(lath(.42,.62,.14),'#26384e',M((0,y+3.98+4.35,0)) @ M((0,0,0),(0,k*TAU/6,0)) @ M((0,0,1.67)),**GLASS(k))
    for x in (-2.05,2.05): window(pc,x,y+2.25,2.47,w=1.0,h=1.25,i=int(x+5),box_=False,shut=False,m=M((0,0,0)))
    return pc
def h_showdown(): # a racing hall under a round roof, chequered, trumpets and flags
    pc=Piece(); Yl='#ffcf33'; Dk='#23283a'; Wt='#fbf7ec'; w,d,h=6.6,5.2,2.3; R0=w/2; N=18; pc.put(steps_(w+.3,d+.3,1,'#c9c0ba',.12)); y=.12
    top=lambda t,k=1.:(math.cos(t)*R0*k,h+math.sin(t)*R0*.86*k)
    for zf,o in ((d/2,1),(-d/2,-1)): # front and back: a wall with a round head, in rings so that it catches the light
        for j in range(3):
            V=[];F=[]
            for i in range(N+1): t=PI*i/N; a=top(t,[0,.4,.72,1][j]); b=top(t,[0,.4,.72,1][j+1]); V+=[(a[0],y+a[1],zf),(b[0],y+b[1],zf)]
            for i in range(N): a=i*2; F+=[(a,a+1,a+3),(a,a+3,a+2)] if o>0 else [(a,a+3,a+1),(a,a+2,a+3)]
            pc.add((V,F),Yl if j<2 else '#ffdd6a',var=.01)
        q=Piece(); wall(q,w,h,d/2,y,0,0 if o>0 else PI,8,3,role=Yl); pc.put(q)
    for s in (1,3): wall(pc,d,h,w/2,y,0,s*HP,5,3,role=BLUE)
    nz=6
    for i in range(N): # the roof, in lanes of blue and white
        t0,t1=PI*i/N,PI*(i+1)/N; c=BLUE if (i//2)%3 else Wt; V=[];F=[]
        for k in range(nz+1): z=(k/nz-.5)*(d+.7); a,b=top(t0,1.05),top(t1,1.05); V+=[(a[0],y+a[1],z),(b[0],y+b[1],z)]
        for k in range(nz): a=k*2; F+=[(a,a+1,a+3),(a,a+3,a+2)]
        U=[(top(t,1.02)[0],y+top(t,1.02)[1],z) for z in (-.5*(d+.7),.5*(d+.7)) for t in (t0,t1)]; e=len(V)-2; E=[V[0],V[1],U[0],U[1],V[e],V[e+1],U[2],U[3]]; X=[(0,2,3),(0,3,1),(4,7,6),(4,5,7)]
        if i in (0,N-1): j=0 if i==0 else 1; q=top(t0 if i==0 else t1,.985); E+=[V[j],V[e+j],(q[0],y+q[1],-.5*(d+.7)),(q[0],y+q[1],.5*(d+.7))]; X+=[(8,9,11),(8,11,10)] if i==0 else [(8,11,9),(8,10,11)]
        pc.add((V,F),c,var=.02); pc.add(([U[0],U[1],U[2],U[3]],[(0,3,1),(0,2,3)]),'#7a5a3a',var=0); pc.add((E,X),c,var=0)
    for i in range(24): # the chequered arch over the front
        t=PI*(i+.5)/24
        for j in range(2): a=top(t,1.0+.075*j-.02); pc.add(plain(.46,.24,.16+.012*((i+j)%2)),[Dk,Wt][(i+j)%2],M((a[0],y+a[1],d/2+.30),(0,0,t+HP)),var=0)
    for x in (1,-1): window(pc,x*2.35,y+1.5,d/2+.02,w=.75,h=.9,i=2,box_=False,shut=False,m=M((0,0,0))); pc.put(flagp(Dk,Wt),M((x*3.35,y+.3,d/2+.35),(0,0 if x>0 else PI,0),1.25)); pc.add(cyl(.30,.36,.5,10),'#e0503a',M((x*3.35,y+.2,d/2+.35)))
    for k in range(3): pc.add(ring(.36,.14,14,6),Dk,M((-3.85,.16+k*.27,1.2)),var=0)
    return pc
def h_impostor(): # the barn at night: plum boards, a crooked roof the colour of the evening, a lantern, straw
    pc=Piece(); B='#8d5570'; T='#f0dfc4'; w,d,h=6.2,5.4,2.7; P_=[(w/2+.38,h-.28),(w*.37,h+1.75),(0,h+2.75)]; y=.1
    prof=[(w/2,0),(w/2,h),(w*.37-.05,h+1.68),(0,h+2.62)]; 
    for zf,o in ((d/2,1),(-d/2,-1)):
        for k in range(16): # upright boards, each a tone of its own
            x0,x1=(k/16-.5)*w,((k+1)/16-.5)*w; hh=lambda x:float(np.interp(abs(x),[0,w*.37-.05,w/2],[h+2.76,h+1.74,h+.36])); n=4; V=[];F=[]
            for j in range(n+1): V+=[(x0+.012,y+hh(x0)*j/n,zf),(x1-.012,y+hh(x1)*j/n,zf)]
            for j in range(n): a=j*2; F+=[(a,a+1,a+3),(a,a+3,a+2)] if o>0 else [(a,a+3,a+1),(a,a+2,a+3)]
            pc.add((V,F),['#8d5570','#84506a','#965d78','#7d4a63'][int(R(k*3+o)*4)],var=.06)
        pc.add(([(-w/2,y,zf-o*.012),(w/2,y,zf-o*.012),(w/2,y+h+.34,zf-o*.012),(w*.36,y+h+1.7,zf-o*.012),(0,y+h+2.7,zf-o*.012),(-w*.36,y+h+1.7,zf-o*.012),(-w/2,y+h+.34,zf-o*.012)],[(0,k,k+1) if o>0 else (0,k+1,k) for k in range(1,6)]),'#4a2c3c',var=0)
    for s in (1,3): wall(pc,d,h+.36,w/2,y,0,s*HP,6,3,role=B)
    for s in (1,-1):
        for j in range(2):
            a,b=P_[j],P_[j+1]
            for q in range(4):
                for k in range(6):
                    f=lambda u,v:(s*(a[0]+(b[0]-a[0])*v+.02),y+.12+a[1]+(b[1]-a[1])*v-.10*math.sin(u*PI),(u-.5)*(d+.9)); u0,u1=(k+.02)/6,(k+.98)/6; v0,v1=q/4,(q+(1.12 if q<3 else 1.0))/4; V=[f(u0,v0),f(u1,v0),f(u1,v1),f(u0,v1)]; V=[(p[0]+s*(.05 if i<2 else 0),p[1]+(.05 if i<2 else 0),p[2]) for i,p in enumerate(V)]; V+=[(V[0][0]-s*.02,V[0][1]-.09,V[0][2]),(V[1][0]-s*.02,V[1][1]-.09,V[1][2])]; pc.add((V,[(0,2,1),(0,3,2),(0,1,5),(0,5,4)] if s>0 else [(0,1,2),(0,2,3),(0,5,1),(0,4,5)]),['#474a86','#3f4278','#50548f','#454a80'][int(R(q*7+k+j*31)*4)],var=.05)
            g=grid(4,1,lambda u,v:(s*(a[0]+(b[0]-a[0])*v),y+.03+a[1]+(b[1]-a[1])*v-.10*math.sin(u*PI),(u-.5)*(d+.8))); pc.add((g[0],g[1][:,::-1] if s<0 else g[1]),'#4a2c3c',var=0)
            g=grid(4,1,lambda u,v:(s*(a[0]+(b[0]-a[0])*v+.015),y+.10+a[1]+(b[1]-a[1])*v-.10*math.sin(u*PI),(u-.5)*(d+.88))); pc.add((g[0],g[1] if s<0 else g[1][:,::-1]),'#3a3d70',var=0)
            if j==0: g=grid(4,1,lambda u,v:(s*(a[0]+.075-.075*v),y+a[1]+(.175-.10*math.sin(u*PI))*(1-v)+(.035-.10*math.sin(u*PI))*v,(u-.5)*(d+.9))); pc.add((g[0],g[1] if s>0 else g[1][:,::-1]),'#3a3d70',var=0) # the edge over the gutter
            L=math.hypot(b[0]-a[0],b[1]-a[1]); [pc.add(box(L+.1,.22,.12,.02),T,M((s*(a[0]+b[0])/2,y+.06+(a[1]+b[1])/2,e*(d/2+.40)),(0,0,-s*math.atan2(b[1]-a[1],a[0]-b[0])))) for e in (1,-1)]
    pc.add(tube([(0,y+h+2.88,-d/2-.45),(0,y+h+2.77,0),(0,y+h+2.88,d/2+.45)],.16,7),'#3a3d70',var=0)
    for x in (1,-1): pc.add(box(.2,h,.12,.02),T,M((x*(w/2-.06),y+h/2,d/2+.05)))
    # the two doors, one a little open, light behind
    pc.add(quad(2.5,2.6,.03),'#ffcf7a',M((0,y+1.3,d/2)),glow=('#ffb347',2.2,'#ffd98a',.35),var=0); pc.add(box(3.1,.2,.16,.03),T,M((0,y+2.72,d/2+.08)))
    for x,z,ry,yy in ((2.45,d/2+.75,.2,.32),(2.95,d/2+1.35,1.2,.32),(2.6,d/2+.9,.7,.92)): pc.add(box(1.05,.6,.66,.08),'#e6c25c',M((x,yy,z),(0,ry,0)),var=.10); [pc.add(box(.07,.63,.69,.02),'#b98a3a',M((x,yy,z),(0,ry,0)) @ M((q,0,0))) for q in (-.28,.28)]
    pc.add(cyl(.05,.05,1.05,6),'#4a2c3c',M((-1.95,y+2.55,d/2-.12),(HP,0,0))); pc.add(cyl(.02,.02,.20,5),'#26242e',M((-1.95,y+2.34,d/2+.82))); pc.add(lathe([(.10,-.36),(.17,-.30),(.19,0),(0,.02)],9),'#ffd98a',M((-1.95,y+2.2,d/2+.82)),glow=('#ffb95a',9,'#fff2d0',.45),var=0); pc.add(lathe([(.23,0),(.08,.16),(0,.18)],9),'#26242e',M((-1.95,y+2.2,d/2+.82)))
    return pc
def bridge_(): # the village's bridge, its sides the right way out
    pc=Piece()
    for v,f,c,o in bridge(): pc.append((v,np.array(f)[:,::-1] if len(f)==60 and c in ('#9a93a0','#8d8694') else f,{'#9a93a0':'#c9c0c4','#8d8694':'#bdb3b8','#a89a8a':'#c4b7a6','#aca5b2':'#ddd6d6'}.get(c,c) if isinstance(c,str) else c,o))
    return pc
# ---------- the outskirts. They were made to be seen from the square; since one can walk everywhere (28 Dec) a tree there is as near as any other ----------
_FC={}
def leaves_(i,n):
    if (i%4,n) not in _FC: _FC[(i%4,n)]=crown(i%4+21,n)
    return _FC[(i%4,n)]
def fir_(seed,k=1.,lo=0): # boughs in rounds, tips hanging, light on top and dark below; its trunk stands in the ground and one walks under it
    pc=Piece(); H=5.2*k+1.5; b=2.35; t=2 if lo else 5 if k>1.2 else 4; R0=.27*H; pc.add(lathe([(.26*k+.05,-.45),(.14*k,b+.8)] if lo else [(.30*k+.06,-.45),(.19*k+.02,.30),(.13*k,b+.6),(.05*k,H*.8)],3 if lo else 6),'#8c6c50',low=(-.2,1.2,.82)); base=hexc(['#3f7d58','#4a8a5c','#377052','#528f5a'][seed%4])
    for i in range(t):
        a=i/t; y=b+(H-b)*a*.90; r=R0*(1-a)**.85+.22*k; hh=(H-b)/t*(1.5 if lo else 1.9); m=(5,4)[i] if lo else 8 if i<2 else 7 if i<4 else 6; q=[]
        for j in range(2*m): an=TAU*(j+.6*i)/(2*m)+seed; e=j%2==0; rr=r*(1+.10*(R(seed*7+i*13+j)-.5))*(1 if e else .70); q.append((rr*math.cos(an),y-(.20 if e else .02)*r+.05*k*(R(seed+j)-.5),rr*math.sin(an)))
        n=len(q); top=[(.30*r*math.cos(TAU*j/m+seed),y+hh*.55,.30*r*math.sin(TAU*j/m+seed)) for j in range(m)]; V=q+top+[(0,min(H*1.05,y+hh),0)]; F=[]
        if lo: F=[(j,n+m,(j+1)%n) for j in range(n)]
        else:
          for j in range(m): a0,a1,a2=2*j,(2*j+1)%n,(2*j+2)%n; u0,u1=n+j,n+(j+1)%m; F+=[(a0,u0,a1),(a1,u0,u1),(a1,u1,a2),(u0,n+m,u1)]
        def col(V,y=y,r=r,hh=hh,base=base): d=np.hypot(V[:,0],V[:,2])/r; f=.80+.42*np.clip(d,0,1)**1.6; return base*f[:,None]*np.array([1.02,1.,.96])
        pc.add((V,F),col,sway=(0,H,.22*k),var=.05); pc.add((q+[(0,y+.12*r,0)],[(j,(j+1)%n,n) for j in range(n)]),'#4f9470',sway=(0,H,.22*k),var=.04)
    return pc
def oak_(seed,k=1.,c=0,lo=0): # a trunk with roots, boughs, a crown of three rounds
    pc=Piece(); h=2.2*k; bark,birch=['#7a5a42','#6e4f3a','#836248'][seed%3],c==6
    pc.add(lathe([(.46*k,-.40),(.27*k,.16*k),(.19*k,.7*k),(.16*k,h),(.10*k,h*1.35)][::4 if lo else 1],4 if lo else 7),'#e9e3d8' if birch else bark,low=(-.2,.9*k,.75))
    if birch and not lo: [pc.add(plain(.17*k,.06*k,.04),'#5a5048',M((.17*k*math.sin(j*2.2),(.7+.38*j)*k,.17*k*math.cos(j*2.2)),(0,j*2.2,0)),var=0) for j in range(4)]
    for j in range(0 if lo else 2): a=seed+j*2.6+.6; pc.add(tube([(0,h*.72,0),(math.cos(a)*.85*k,h*1.25,math.sin(a)*.85*k)],.085*k,4,.04*k,caps=False),'#e9e3d8' if birch else bark)
    lc=['#58983f','#69a848','#4f8f45','#7cb14c','#8fb24a','#dd9a3c','#8dbb57'][c]
    for j,(p,s,n) in enumerate((((0,h+.95*k,0),(1.12,.98,1.12),120),((math.cos(seed+.6)*.92*k,h+.50*k,math.sin(seed+.6)*.92*k),(.80,.66,.80),64),((math.cos(seed+3.2)*.90*k,h+.62*k,math.sin(seed+3.2)*.90*k),(.84,.70,.84),64))[:2 if lo else 3]): pc.add(leaves_(seed+j,(44,22)[j] if lo else n),leafcol(lc,1.28),M(p,(0,seed*1.7+j,0),tuple(q*k for q in s)),sway=(-1.2,2.2,.45*k),var=.07)
    return pc
def bush_(seed,k=1.):
    pc=Piece(); m=lambda lo:M((0,(.30 if lo else .42)*k,0),(0,seed,0),(.62*k,.46*k,.58*k))
    for n,o in ((64,dict(opt=1)),(26,dict(lo=1))): pc.add(leaves_(seed,n),leafcol(['#5f9a45','#74ab50','#548d47'][seed%3],1.25),m('lo' in o),var=.08,**o)
    if seed%2: # its flowers sit on the leaves
        V=pc[0][0]; d=[(math.cos(j*2.1+seed),.55+.5*R(j+seed),math.sin(j*2.1+seed)) for j in range(4)]; at={int(np.argmax((V-[0,.42*k,0])@np.array(q))) for q in d}; [pc.add(ball(.07*k,4,3),['#ff8fa8','#fff3df','#ffd35c'][seed%3],M(tuple(V[i]*[.96,1,.96])),opt=1) for i in sorted(at)]
    return pc
def rock_(q,c): return Piece([]).add(lathe([(.80*q,-1.15),(1.04*q,-.12),(.92*q,.16*q),(.56*q,.46*q),(0,.56*q)],8),c)
def stone_(c): return Piece([]).add(ball(.42,7,4),c)
def shroom(seed): pc=Piece(); [(pc.add(lathe([(.05*q,-.05),(.04*q,.16*q)],5),'#f3ead8',M((x,0,z)),opt=q<1.2),pc.add(lathe([(0,.14*q),(.15*q,.13*q),(.11*q,.23*q),(0,.27*q)],7,(1,)),['#d94a3a','#e0913c'][seed%2],M((x,0,z)),var=0,opt=q<1.2)) for x,z,q in ((0,0,1.3),(.22,.10,.9),(-.10,.2,.7))]; return pc
def log_(seed): pc=Piece(); pc.add(tube([(-1.1,.20,0),(0,.23,.05),(1.0,.19,0)],.22,8),'#7a5a42',low=(0,.4,.75)); [pc.add(cyl(.17,.17,.045,8),'#d9b98a',M(((.985,.19,0) if s>0 else (-1.085,.20,0)),(0,0,-s*HP)),var=0) for s in (1,-1)]; pc.add(tube([(.3,.35,.05),(.45,.62,.15)],.06,5,.04),'#7a5a42',opt=1); return pc
# What stands in the village in the painted style (29 Dec 2026, the owner: "Stylised houses like this. Details like this in the models and texturing", "Even in general if possible") isn't baked here:
# tools/painted/village.py and trees.py make it, village-painted.js draws it. The plain shapes above still stand in its place while the light is worked out, so its shade lies on the ground and nobody walks
# through it; they go into a part of their own, "ghost", that is never written. THINGS says what stands where, for the head of the file (trees.py).
THINGS=[]
def ghosts(name,f):
    def g(*a,**k): p=f(*a,**k); p.ghost=(name,a); return p
    return g
def letter(): pc=Piece(); pc.add(plain(.10,1.2,.10),ST,M((0,.35,0))); pc.add(plain(.30,.32,.44),ST,M((0,1.12,0))); return pc
def churn(): pc=Piece(); pc.add(plain(.34,.9,.34),ST,M((0,.15,0))); pc.add(plain(.36,.36,.70),ST,M((0,.77,.04))); return pc
def picket(): return Piece().add(plain(1.76,.54,.05),ST,M((0,.27,0)))
CLOTH=lambda pc,x,y,z,w,h,ry=0: pc.add(plain(w,h,.02),ST,M((x,y-h/2,z),(0,ry,0)),sway=(-9,-8,.02)) # one goes through a sheet
def hoist():
    pc=Piece(); pc.add(plain(.09,2.4,.09),ST,M((0,.9,0)))
    for sd,x,w,h in ((0,.02,1.4,.70),(1,.05,1.05,.92),(2,.05,1.2,.62),(3,0,.86,.62)): a=sd*HP; r=.86; CLOTH(pc,x*math.cos(a)+r*math.sin(a),2.09,-x*math.sin(a)+r*math.cos(a),w,h,a)
    return pc
def washing():
    pc=Piece(); [pc.add(plain(.10,2.3,.10),ST,M((x,.8,0))) for x in (-1.8,1.8)]; [CLOTH(pc,x,1.84,z,w,h) for z,x,w,h in ((.28,-1.0,1.10,.98),(.28,.45,1.30,.78),(-.28,-.70,.50,.62),(-.28,.55,1.20,.90))]; return pc
tree,bench,lamppost,well,cart,stall,shop,fir_,oak_,bush_,log_,rock_,stone_,fountain,letter,churn,picket,hoist,washing=[ghosts(f.__name__,f) for f in (tree,bench,lamppost,well,cart,stall,shop,fir_,oak_,bush_,log_,rock_,stone_,fountain,letter,churn,picket,hoist,washing)]
_put=Piece.put
def put_(s,p,m=None,tint=None,**o):
    g=getattr(p,'ghost',None)
    if g is None or m is None: return _put(s,p,m,tint,**o)
    if o.get('lo'): return s
    THINGS.append((g[0],g[1],np.array(m,float))); return _put(W['ghost'],p,m,tint)
Piece.put=put_
# ── the houses people live in ── (30 Dec 2026: the owner chose all five Australian kinds.) tools/painted/homes.py draws them, homeplan.py says where one walks on them, village-houses.js shows them; here is what stands
# where, and their plain shapes for the shade. No two neighbours alike: HOME counts on through each kind's looks. A mirrored house has every x the other way round.
import homeshape
PLAN=homeshape.PLAN; HOMES=[]; NLOOK={}
def home(kind,look=0,mir=0,l=2):
    V,F=homeshape.shape(kind,l); V=V.copy()
    if mir: V[:,0]*=-1; F=F[:,::-1]
    pc=Piece(); pc.add((V,F),'#cfc0a8',var=0); pc.ghost=('home',(kind,look,mir)); return pc
def corners(kind,mir,x,z,ry,gap=0,steps=1,n=None): # the house's foot (and its steps) on the ground: points n metres apart, or its four corners
    x0,x1,z0,z1=PLAN[kind]['foot']; z1=max(z1,PLAN[kind]['front']) if steps else z1; a=np.linspace(x0-gap,x1+gap,2 if n is None else max(2,int((x1-x0+2*gap)/n)+1)); b=np.linspace(z0-gap,z1+gap,2 if n is None else max(2,int((z1-z0+2*gap)/n)+1)); c,s=math.cos(ry),math.sin(ry); return [(x+(-u if mir else u)*c+v*s,z-(-u if mir else u)*s+v*c) for u in a for v in b]
# What a house stands on where the land falls away under it. (30 Dec 2026: it was one grey plate as wide as the whole plot; on a slope its bare side looked out under the walls, and beside a homestead it lay in the grass like a slab as far as the water tank.) Now as wide as the walls or posts above it, laid of stones, and the tank has a small one of its own
FOOTING={'homestead':[(-3.12,3.12,-2.22,2.27),(3.42,5.08,-1.58,.08)],'beach':[(-4.42,4.42,-1.02,1.02)],'queenslander':[(-2.0,2.9,-1.55,2.62)]}
def footing(W_,kind,m,k,base,seed):
    x0,x1,z0,z1=PLAN[kind]['foot']; COL=['#cdbdb0','#c0b0a6','#d9cabb','#bdb1a4','#b3a59b','#d2c3ab']
    for i_,(a0,a1,b0,b1) in enumerate(FOOTING.get(kind,[(x0+.14,x1-.14,z0+.17,z1-.17)])):
        a0,a1=sorted((k*a0,k*a1)); W_.add(box(a1-a0,base-.03,b1-b0,.03),'#a39788',m @ M(((a0+a1)/2,-(base+.03)/2,(b0+b1)/2)),var=.05)
        for side,(p,q) in enumerate((((a0,b1),(a1,b1)),((a1,b1),(a1,b0)),((a1,b0),(a0,b0)),((a0,b0),(a0,b1)))): # each side from left to right as one stands before it
            L=math.hypot(q[0]-p[0],q[1]-p[1]); d=((q[0]-p[0])/L,(q[1]-p[1])/L); o=(-d[1],d[0]); o=(-o[0],-o[1]) if (o[0]*((a0+a1)/2-p[0])+o[1]*((b0+b1)/2-p[1]))>0 else o
            def land(t): w=m @ np.array([p[0]+d[0]*t+o[0]*.12,0,p[1]+d[1]*t+o[1]*.12,1]); return max(gy(float(w[0]),float(w[2])),-9)-float(w[1])
            y=-.045; r=0; low_=min(land(t) for t in np.linspace(0,L,9))
            while y>low_+.02 and r<8:
                h=.27+.07*R(seed*3+r+side); n=max(1,round(L/(.62+.12*R(seed+r*5+side)))); cut=[min(L,max(0,(j+((r%2)*.5 if 0<j<n else 0)+(.2*(R(seed*7+r*31+j+side*3)-.5) if 0<j<n else 0))/n*L)) for j in range(n+1)]
                for j in range(n):
                    a,b=cut[j]+.012,cut[j+1]-.012
                    if b-a<.08 or y<min(land(a),land(b))+.02: continue
                    c=COL[int(R(seed*11+r*17+j*3+side)*6)]; e=.035+.02*R(j*5+r+seed); P=lambda t,g,y_:(p[0]+d[0]*t+o[0]*g,y_,p[1]+d[1]*t+o[1]*g); u=.035; Y0,Y1=y-.012,y-h+.012; X=[P(a+u,e,Y0-u),P(b-u,e,Y0-u),P(b-u,e,Y1+u),P(a+u,e,Y1+u),P(a,-.01,Y0),P(b,-.01,Y0),P(b,-.01,Y1),P(a,-.01,Y1)]
                    T=[(0,1,2),(0,2,3)]+[t for i in range(4) for t in ((4+i,4+(i+1)%4,(i+1)%4),(4+i,(i+1)%4,i))]; A_,B_,C_=(np.array(X[i]) for i in (0,1,2)); T=T if np.dot(np.cross(B_-A_,C_-A_),(o[0],0,o[1]))>0 else [(x,z,y_) for x,y_,z in T]
                    W_.add((X,T),c,m,var=.06,opt=1); W_.add(([P(a,.02,Y0),P(b,.02,Y0),P(b,.02,Y1),P(a,.02,Y1)],T[:2]),c,m,var=.06,lo=1)
                y-=h; r+=1
def settle(kind,x,y,z,ry,at,meta,look=None,mir=0,chim=1,l=2,base=2.6): # one house: what stops whoever walks, its shade, a stone foot where the land falls away, its smoke
    look=NLOOK.get(kind,0) if look is None else look; NLOOK[kind]=look+1; look%=len(PLAN[kind]['looks']); m=M((x,y,z),(0,ry,0)); W[at].put(home(kind,look,mir,l),m); HOMES.append((kind,x,y,z,ry,mir)); x0,x1,z0,z1=PLAN[kind]['foot']; k=-1 if mir else 1
    if base: footing(W[at],kind,m,k,base,len(HOMES))
    c=m @ np.array([k*(x0+x1)/2,0,(z0+z1)/2,1]); SOLID.append(('r',float(c[0]),float(c[2]),ry,(x1-x0)/2,(z1-z0)/2))
    for q in PLAN[kind]['chim'][:chim]: v=m @ np.array([k*q[0],q[1],q[2],1]); meta['chim'].append([round(float(t),2) for t in v[:3]])
def fits(kind,mir,x,z,ry,ly,road=1.9): # is there room, and how high does it stand: its steps on the ground, nowhere more than a step of land inside its rooms, no foot too high in the air. None: no
    P=corners(kind,mir,x,z,ry,.35,1,.9)
    if any(offroad(*p)<road or stream.away(*p)<3.2 or min(math.hypot(p[0]-a,p[1]-b) for a,b in TREES12)<5.5 or math.hypot(*p)>EDGE-9 for p in P) or crowded(P): return None
    c,s=math.cos(ry),math.sin(ry); f=PLAN[kind]['front']; u0=(PLAN[kind]['floors'] or [[-3.8,-3.4]])[0]; u=(u0[0]+u0[1])/2*(-1 if mir else 1); y=ly(x+u*c+f*s,z-u*s+f*c)-.03; H=[ly(*p) for p in corners(kind,mir,x,z,ry,0,0,1.)]
    return y if max(H)-y<.34 and y-min(H)<1.1 and apart(kind,mir,x,z,ry) else None
def crowded(P): # does one of these points lie in anything that stands there
    if any(-17<u<21.5 and -4<v<10 for u,v in (hbuv(x,z) for x,z in P)): return True # the harbour's quay and yard
    for q in SOLID:
        if q[0]=='c':
            if any(math.hypot(x-q[1],z-q[2])<q[3]+.25 for x,z in P): return True
        elif q[0]=='r':
            c,e=math.cos(q[3]),math.sin(q[3])
            if any(abs((x-q[1])*c-(z-q[2])*e)<q[4]+.45 and abs((x-q[1])*e+(z-q[2])*c)<q[5]+.45 for x,z in P): return True
    return any(math.hypot(x-q[0],z-q[1])<q[2]+.2 for q in DISCS for x,z in P)
def lookless(kind,x,z): # the look that no house of the same kind close by wears
    n=len(PLAN[kind]['looks']); near_=[(math.hypot(x-h[1],z-h[3]),h[6]) for h in PLACED if h[0]==kind]; return min(range(n),key=lambda i:(sum(1/(d+1) for d,l in near_ if l==i),(i*7+len(PLACED))%n))
PLACED=[]; ACTIVE=[]; WALKS=[] # what is left free round a house: APART metres between any two roofs, verandahs or steps, seen from above (the owner's order through the main chat, 30 Dec 2026; tests/check-v2-houses.js holds .95). WALKS: the garden paths, points along them
APART=1.25
def apart(kind,mir,x,z,ry,least=APART):
    E=homeshape.rimat(kind,x,z,ry,mir)
    return all(math.hypot(h[1]-x,h[3]-z)>13.5 or homeshape.gap(E,homeshape.rimat(h[0],h[1],h[3],h[4],h[5]))>=least for h in PLACED) and all(homeshape.gap(E,A)>=least for A in ACTIVE) and all(math.hypot(a-x,b-z)>8 or np.hypot(E[:,0]-a,E[:,1]-b).min()>.9 for a,b in WALKS)
# ── doors and signs of the activities ── (30 Dec 2026, the owner: "Door texture on the left here looks incomplete at least those black lines", "if that is meant to be a clock at the top there, the hand(s) are not
# right".) Small shapes don't live through what makes the light file lighter (tools/lighten.mjs): a round door grew square there, a book was crumpled. They are painted pieces now, the same outline on every level
# (tools/painted/village.py, by these names); what follows are only their plain shapes, for the shade. A sign's middle lies UP over its own foot.
UP=1.5
def up_(p): q=Piece(); q.put(p,M((0,UP,0))); return q
def doorwhere(): d=Piece(); door(d,0,0,2,wd=1.35,h=2.4); return d
def doorstamp(): d=Piece(); door(d,0,.12,4,wd=1.4,h=2.4); return d
def doororigin(): d=Piece(); door(d,0,0,2,wd=1.12,h=2.05); return d
def gateshow(): V=[(-1.35,0),(1.35,0),(1.35,2.0)]+[(1.35*math.cos(t),2.0+1.0*math.sin(t)) for t in np.linspace(.3,PI-.3,8)]+[(-1.35,2.0)]; pc=Piece(); pc.add(slab([(a*1.16,b*1.07) for a,b in V],.16,.04),'#fbf7ec',var=0); pc.add(slab(V,.10,.03),'#2f4f94',M((0,.02,.09)),var=0); return pc
def barndoor(): pc=Piece(); [pc.add(box(1.32,2.55,.08,.02),'#84506a',M((s*1.35,0,.04),(0,s*op,0)) @ M((-s*.665,1.3,0))) for s,op in ((1,.62),(-1,0))]; return pc
def signwhere(): return up_(glassy(.8))
def signorigin(): p=Piece(); p.put(book(1.05,'#2f5196'),M((0,0,0),(-.12,0,0))); return up_(p)
def signstamp(): p=Piece(); p.add(cyl(.90,.90,.18,26),'#f0b43a',M((0,0,0),(HP,0,0)),var=0); return up_(p)
def signimpostor(): p=Piece(); p.add(cyl(.80,.80,.10,24),'#6a4fa8',M((0,0,0),(HP,0,0)),var=0); [p.add(box(.62,.92,.06,.03),'#fffaf0',M((s*1.35,-.45,0),(0,0,-s*.24)),var=0) for s in (1,-1)]; return up_(p)
def signshow(): p=Piece(); [p.add(horn(1.05),'#dfe7f2',M((0,0,0),(0,0,s*.72)),var=0) for s in (1,-1)]; return up_(p)
def signride(): p=Piece(); p.add(ring(.55,.13,18,7),'#2b2f36',M((0,0,0),(HP,0,0)),var=0); p.add(cyl(.42,.42,.06,18),'#fff6e2',M((0,0,0),(HP,0,0)),var=0); return up_(p)
FITS=dict(where=[(doorwhere,(0,.45,1.20)),(signwhere,(0,4.87,2.76))],stamp=[(doorstamp,(0,.16,2.45)),(signstamp,(0,3.80,2.68))],showdown=[(gateshow,(0,.12,2.60)),(signshow,(0,6.04,2.62))],impostor=[(barndoor,(0,.10,2.70)),(signimpostor,(0,4.10,2.71))],origin=[(doororigin,(0,0,1.35)),(signorigin,(0,3.35,1.52))],ride=[(signride,(0,3.72,2.84))])
def fit_(id,at,m): # what belongs to a house, set where the house stands
    for f,(x,y,z) in FITS[id]: p=f(); p.ghost=(f.__name__,()); W[at].put(p,m @ M((x,y-(UP if f.__name__.startswith('sign') else 0),z)),paints(2))
def hedge_(P,y): # along a line: rounded, uneven, its foot in the ground on both sides
    pc=Piece(); P=np.array(P,float); n=len(P); t=np.gradient(P,axis=0); t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6); prof=[(-.44,-.35),(-.50,.42),(-.24,.86),(.22,.90),(.50,.45),(.44,-.35)]; m=len(prof); V=[]
    for i in range(n):
        e=.72 if i in (0,n-1) else 1; d=np.array([-t[i,1],t[i,0]]); c=y(P[i,0],P[i,1])
        for j,(a,b) in enumerate(prof): p=P[i]+d*(a*e+.12*(R(i*7+j+n)-.5)); g=y(*p) if b<0 else c; V.append((p[0],g+b*(e if b>0 else 1)+(.14*(R(i*5+j)-.5) if b>0 else 0),p[1]))
    F=[]
    for i in range(n-1):
        for j in range(m-1): a=i*m+j; b=a+m; F+=[(a,b,a+1),(a+1,b,b+1)]
    F+=[(0,j,j+1) for j in range(1,m-1)]+[((n-1)*m,(n-1)*m+j+1,(n-1)*m+j) for j in range(1,m-1)]; V=np.array(V); q=V[F[0][0]]; 
    a,b,c=[V[k] for k in F[m]] if n>1 else [V[k] for k in F[0]]
    if np.cross(b-a,c-a)[1]<0: F=[f[::-1] for f in F]
    pc.add((V,F),lambda V:hexc('#5f9a48')*(1+.22*noise(V[:,0]*1.7,V[:,2]*1.7+V[:,1]*2)[:,None])*(.72+.40*np.clip((V[:,1]-V[:,1].min())/max(.5,np.ptp(V[:,1])),0,1))[:,None],var=.04); return pc
def wallcol(V,top): # the ground of a terrace is pale, the joints of its wall are dark
    return np.where((V[:,1]>top)[:,None],hexc('#c0b2aa'),hexc('#8d8078'))
def masonry(W_,x,z,top,r1,low,r0,seed): # the wall under a round terrace (30 Dec 2026, "a plain grey surface without stones or joints"): stones in courses with their joints, a coping, ivy that hangs over it here and there. top, r1: its upper edge, low, r0: its foot
    rad=lambda y:r1+(r0-r1)*(top-y)/(top-low); g=lambda a,r:max(gy(x+math.cos(a)*r,z+math.sin(a)*r),-9); free=lambda a,r,y:float(stream.field(np.array([[x+math.cos(a)*r,y,z+math.sin(a)*r]]))[0])>.5; P=lambda a,r,y:(x+math.cos(a)*r,y,z+math.sin(a)*r)
    COL=['#cdbdb0','#c0b0a6','#d9cabb','#bdb1a4','#b3a59b','#d2c3ab']; foot_=min(g(q,r1+.4) for q in np.arange(48)/48*TAU)-.15; y=top-.20; k=0
    while y>foot_:
        h=.36+.12*R(seed*3+k); lo_=y-h; n=max(12,round(TAU*r1/(.78+.12*R(seed+k*5)))); cut=[(j+(k%2)*.5+.22*(R(seed*7+k*31+j%n)-.5))/n*TAU for j in range(n+1)]; cut[n]=cut[0]+TAU
        for j in range(n):
            a,b=cut[j]+.018/r1,cut[j+1]-.018/r1; m=(a+b)/2
            if y<min(g(a,r1+.25),g(b,r1+.25))+.02 or not free(m,r1+.3,y): continue
            q=R(seed*11+k*17+j*3); col=COL[int(q*6)]; col='#a9b183' if q*37%1>.90 and k<2 else col; ra,rb=rad(y),rad(lo_); e=.05+.035*R(j*5+k+seed); d=.045; da=d/r1; Y=[y-.018,lo_+.018]
            F_=[P(a+da,ra+e,Y[0]-d),P(b-da,ra+e,Y[0]-d),P(b-da,rb+e,Y[1]+d),P(a+da,rb+e,Y[1]+d),P(a,ra-.01,Y[0]),P(b,ra-.01,Y[0]),P(b,rb-.01,Y[1]),P(a,rb-.01,Y[1])]; T=[(0,1,2),(0,2,3)]+[t for i in range(4) for t in ((4+i,4+(i+1)%4,(i+1)%4),(4+i,(i+1)%4,i))]
            W_.add((F_,T),col,var=.06,opt=1); W_.add(([P(a,ra+.03,Y[0]),P(b,ra+.03,Y[0]),P(b,rb+.03,Y[1]),P(a,rb+.03,Y[1])],[(0,1,2),(0,2,3)]),col,var=.06,lo=1)
        y-=h; k+=1
    n=round(TAU*r1/.98) # the coping, a hand wider than the wall
    for j in range(n):
        a,b=[(j+u)/n*TAU for u in (.012,.988)]; m=(a+b)/2
        if g(m,r1+.3)>top-.16 or not free(m,r1+.3,top): continue
        t=top+.03+.012*R(j+seed); X=[P(q,r,y_) for q in (a,b) for r,y_ in ((r1-.34,t),(r1+.12,t),(r1+.17,t-.05),(r1+.17,top-.19),(r1-.02,top-.19))]; Q=[(i,i+1,i+6,i+5) for i in range(4)]; c=COL[int(R(seed+j*7)*3)]
        T=[t_ for q in Q for t_ in ((q[0],q[2],q[1]),(q[0],q[3],q[2]))]; W_.add((X,T+[(0,1,2),(0,2,3),(0,3,4),(5,7,6),(5,8,7),(5,9,8)]),c,var=.05,opt=1); W_.add(([X[i] for i in (0,2,3,5,7,8)],[(0,4,1),(0,3,4),(1,5,2),(1,4,5)]),c,var=.05,lo=1)
    for i in range(9): # ivy over the edge, with a blossom here and there
        a=(i+.8*R(seed*13+i))/9*TAU; hang=top-g(a,r1+.3)
        if hang<.7 or not free(a,r1+.4,top) or R(seed+i*3)<.25: continue
        L=min(hang-.15,.55+.8*R(i+seed*5)); w=.5+.5*R(i*3+seed); num=int(16+16*w); V=[];F=[]
        for j in range(num):
            u=R(seed+i*50+j*3); v=R(seed+i*50+j*3+1)**1.2*(1-abs(u-.5)*1.1); q=a+(u-.5)*w*1.6/r1; yy=top+.05-v*L; rr=(rad(yy) if yy<top-.1 else r1)+.19+.05*R(j); s=.13+.06*R(j+2); r_=R(j+i)*2-1; o=len(V); V+=[P(q,rr+.02,yy+s*.7),P(q+s*.62/r1,rr+.05,yy+r_*.04),P(q+r_*.03,rr+.03,yy-s*.95),P(q-s*.62/r1,rr+.05,yy-r_*.04)]; F+=[(o,o+1,o+2),(o,o+2,o+3)]
        cl=['#5b8f42','#6ea24a','#4d7f3e'][i%3]; W_.add((V,F),cl,var=.16,opt=1); W_.add((V[:len(V)//8*4],F[:len(F)//8*4]),cl,var=.16,lo=1)
        X=[(R(seed+i*9+j)-.5,R(seed+i*9+j+40)) for j in range(5)]; B_=[(a+u*w*1.3/r1,top-.06-.75*L*v*(1-abs(u))) for u,v in X]; [W_.add(([P(q+math.cos(t)*.055/r1,r1+.30,y_+math.sin(t)*.055) for t in np.arange(6)/6*TAU][::-1],[(0,j,j+1) for j in range(1,5)]),['#ff9ab0','#fff3df','#ffd35c'][(i+n_)%3],var=0,**({} if n_%2 else dict(opt=1))) for n_,(q,y_) in enumerate(B_)]
ACTS=(('showdown',.20,25.2,h_showdown),('impostor',.66,25.4,h_impostor),('where',PI-.20,25.4,h_where),('stamp',PI-.66,25.2,h_stamp))
# ---------- the whole of it ----------
def gardens(ly,taken,tk,bare,far): # ── from the road to every front door ── (30 Dec 2026, "the houses stand straight on the grass: small garden paths, stepping stones or trodden earth", "a few low fences, letterboxes or washing lines where they stay light")
    STONES=[]; n=dict(path=0,stone=0,letter=0,churn=0,picket=0,hoist=0,washing=0); LATE=[]
    def loc(h,u,v): _,x,_,z,ry,mir=h[:6]; u=-u if mir else u; return x+u*math.cos(ry)+v*math.sin(ry),z-u*math.sin(ry)+v*math.cos(ry)
    LINES=[]; rims=[homeshape.rimat(h[0],h[1],h[3],h[4],h[5]) for h in PLACED]
    def free(x,z,r,i=None,road=0.): # nothing stands there, no roof over it, no path, no water
        return not (abs(hbuv(x,z)[0]-2)<19.5 and -4<hbuv(x,z)[1]<10) and offroad(x,z)>1.9+road and beside(x,z)>road and dry(x,z) and stream.away(x,z)>3.4+r and not crowded([(x,z)]) and all(np.hypot(E[:,0]-x,E[:,1]-z).min()>r for E in rims) and all(math.hypot(x-a,z-b)>r+.5 for a,b in WALKS) and all(math.hypot(x-a,z-b)>3+r for a,b in TREES12) and all(math.hypot(x-a,z-b)>r+e*.5 for a,b,e in LATE) and all(math.hypot(x-a,z-b)>1.15+r for a,b in FEET_)
    LANES=[(RC[i],1.9) for i in (1,2,3)]+[(RC[0][RC[0][:,1]>-46],1.9),(curve([(10.2,-74.6),(12.4,-81.6),(17.5,-84.2),(23.5,-82.2),(28.6,-82.0)]),1.9),(curve([(6.0,-41.4),(5.5,-44.2),(4.7,-46.4),(2.4,-47.5),(-4,-47.5),(-16,-46),(-28,-41),(-39,-35.2),(-44.6,-35.8)]),1.2),(curve([(9.3,-41.0),(11.6,-40.9),(13.6,-39.2),(16.2,-37.9),(20,-36.9),(24,-34.5),(28,-34.3),(33,-35),(40,-34),(46,-20),(43.7,-5.2)]),1.2),(RC[6],1.2),(RC[7],1.2)] # the roads as paths.py lays them
    FEET_=[loc(h,(f[0]+f[1])/2,f[3]+e) for h in PLACED for f in PLAN[h[0]]['floors'] if f[5]<.1 for e in (.1,.9)]
    ENDS=[(float(p),float(q),hw) for L_,hw in LANES for a_,b_ in zip(np.array(L_),np.array(L_)[1:]) for p,q in a_+(b_-a_)*np.arange(4)[:,None]/4]; EP=np.array(ENDS); done=[]; dry=lambda x,z:ly(x,z)>WATER+.30; beside=lambda x,z:float((np.hypot(EP[:,0]-x,EP[:,1]-z)-EP[:,2]).min())
    for i,h in enumerate(PLACED):
        if h[0]=='beach': continue # on the sand one goes wherever one likes
        P_=PLAN[h[0]]; fl=[f for f in P_['floors'] if f[5]<.1]; doors=[((f[0]+f[1])/2,f[3]) for f in fl] or [(-3.6,1.55),(-1.2,1.55),(1.2,1.55),(3.6,1.55)]; r=math.hypot(h[1],h[3]); ring=r<27; mine=[]
        for u,v in doors:
            a=np.array(loc(h,u,v-.12)); fwd=np.array(loc(h,u,v+1))-loc(h,u,v); best=None
            if ring: b=a*(PLAZA+.12)/np.hypot(*a); best=[a+(b-a)*t for t in np.linspace(0,1,max(3,int(np.hypot(*(b-a))/.5)))]
            else:
                T=[(p[:2],p[2]-.28) for p in ENDS if abs(p[0]-a[0])<40 and abs(p[1]-a[1])<40]+[(p,.2) for p in done]; T=sorted(T,key=lambda t:math.hypot(t[0][0]-a[0],t[0][1]-a[1])-t[1]+(2.2 if (np.array(t[0])-a)@fwd<.55*np.hypot(*(np.array(t[0])-a)) else 0))
                for (p,off) in T[:260:4]:
                    d=np.array(p)-a; L=np.hypot(*d); 
                    if L<off+.2 or d@fwd<.12*L: continue
                    b=np.array(p)-d/L*off; L-=off; t=np.linspace(0,1,max(3,int(L/.55)+2))[:,None]; c1=a+fwd*L*.42; side=np.array([-d[1],d[0]])/np.hypot(*d); c2=b-d/np.hypot(*d)*L*.30+side*min(1.1,L*.10)*(R(i*7+3)-.5)*2; Q=(1-t)**3*a+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*b; Q=list(Q)
                    if all(k<2 or (stream.away(*q)>3.3 and dry(*q) and not crowded([tuple(q)]) and all(j==i or np.hypot(E[:,0]-q[0],E[:,1]-q[1]).min()>.55 for j,E in enumerate(rims) if math.hypot(PLACED[j][1]-q[0],PLACED[j][3]-q[1])<8)) for k,q in enumerate(Q)): best=Q; break
            if best is None: # something stands between: round it, step by step over a net of half metres
                import heapq; o=a+fwd*.7; c0=(round(float(o[0])*2),round(float(o[1])*2)); D={c0:0.}; FROM={}; todo=[(0.,c0)]; OK={}; end=None; goal=np.array(done) if done else np.zeros((0,2))
                def open_to(c):
                    if c not in OK: x_,z_=c[0]/2,c[1]/2; OK[c]=stream.away(x_,z_)>3.3 and dry(x_,z_) and not crowded([(x_,z_)]) and all(np.hypot(E[:,0]-x_,E[:,1]-z_).min()>(.62 if j!=i else .30) and not (abs(PLACED[j][1]-x_)<1 and abs(PLACED[j][3]-z_)<1) for j,E in enumerate(rims) if math.hypot(PLACED[j][1]-x_,PLACED[j][3]-z_)<8)
                    return OK[c]
                while todo and len(D)<40000:
                    w,c=heapq.heappop(todo); x_,z_=c[0]/2,c[1]/2
                    if w>D[c]: continue
                    if beside(x_,z_)<-.2 or len(goal) and np.hypot(goal[:,0]-x_,goal[:,1]-z_).min()<.3: end=c; break
                    for e in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
                        q=(c[0]+e[0],c[1]+e[1]); w2=w+math.hypot(*e)*.5*(1+.25*R(q[0]*13+q[1]*7))
                        if w2<D.get(q,1e9) and open_to(q): D[q]=w2; FROM[q]=c; heapq.heappush(todo,(w2,q))
                if end is None: print('no path to',h[:4]); continue
                X=[end]
                while X[-1]!=c0: X.append(FROM[X[-1]])
                X=np.array([a]+[np.array(c)/2 for c in X[::-1]]); 
                for _ in range(6): X[1:-1]=X[1:-1]*.5+(X[:-2]+X[2:])*.25
                best=[q for q in X]
            mine.append(best); LINES.append([i]+[round(float(c),1) for q in best[:-1:4]+[best[-1]] for c in q]); S=np.array(best); L=float(np.hypot(*np.diff(S,axis=0).T).sum()); n['path']+=1
            if L<7.5 and (ring or i%5<3): # stepping stones: flat, none like another
                s_=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(S,axis=0).T))]); at_=lambda q: np.array([float(np.interp(q,s_,S[:,c])) for c in (0,1)]); others=np.array(done) if done else np.zeros((0,2))
                def ends(p): return beside(*p)<.10 or math.hypot(*p)<PLAZA+.10 or len(others) and np.hypot(others[:,0]-p[0],others[:,1]-p[1]).min()<.62 # the road, the square, another house's path: they lie beside it, never on it
                full=.22; 
                while full+.03<L and not ends(at_(full+.03)): full+=.03
                gap=.09; m=max(1,round((full-.22+gap)/.62)) if full>.55 else 0; half=((full-.22+gap)/max(1,m)-gap)/2 # (30 Dec 2026, "the stepping stones overlap and look stacked on one another", "like a thick slab")
                for k in range(m):
                    c_=.22+half+k*(2*half+gap); p=at_(c_); d=at_(min(L,c_+.12))-at_(max(0,c_-.12)); d/=max(1e-6,np.hypot(*d)); side=np.array([-d[1],d[0]]); j=i*31+k*7+int(u*3); p=p+side*(R(j)-.5)*.10; w=.36+.09*R(j+1); an=(np.arange(7)+R(j+2))/7*TAU
                    P7=[p+d*math.cos(q_)*half*(.86+.14*R(j*3+c))+side*math.sin(q_)*w*(.84+.16*R(j*3+c+9)) for c,q_ in enumerate(an)]; P7=P7 if sum(a_[0]*b_[1]-a_[1]*b_[0] for a_,b_ in zip(P7,P7[1:]+P7[:1]))>0 else P7[::-1] # one way round, seen from above
                    if any(ends(q_) and k==m-1 and beside(*q_)<.03 for q_ in P7): P7=[q_-d*.07 for q_ in P7]
                    x,z=p; STONES.append([i]+[round(float(c),2) for q_ in P7 for c in q_]); G7=[ly(*q_) for q_ in P7]; flat_=max(ly(x,z)-sum(G7)/7,0) # it lies in the slope of the grass, a finger above it, its edge rounded
                    V=[(q_[0]*.90+x*.10,g+flat_+.030,q_[1]*.90+z*.10) for q_,g in zip(P7,G7)]+[(q_[0],g+flat_+.014,q_[1]) for q_,g in zip(P7,G7)]+[(q_[0],g-.07,q_[1]) for q_,g in zip(P7,G7)]
                    F=[(0,q_+1,q_) for q_ in range(1,6)]+[t_ for o in (0,7) for q_ in range(7) for t_ in ((o+q_,o+(q_+1)%7,o+q_+7),(o+(q_+1)%7,o+(q_+1)%7+7,o+q_+7))]; [W[far(x,z)].add((np.array(V)-[0,e_,0],F_),['#cdbdb0','#c0b0a6','#d9cabb','#bdb1a4'][int(R(j+5)*4)],var=.06,way=1,**o_) for F_,e_,o_ in ((F,0,dict(opt=1)),(F[:5],.004,dict(lo=1)))]; n['stone']+=1
            else: # trodden earth, its edges in the grass
                t=np.gradient(S,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); V=[]; cols=(-1,-.5,.5,1)
                for k,p in enumerate(S):
                    d=np.array([-t[k,1],t[k,0]]); hw=.50+.09*(R(i*5+k)-.5)+(.22*max(0,1-(len(S)-1-k)/2.) if not ring else 0)
                    for c in cols: q=p+d*c*(hw+.08*(R(i*11+k*4+c*3)-.5)); V.append((q[0],ly(*q)+(.045+.0010*r if abs(c)<1 else -.015),q[1]))
                F=np.array([t_ for k in range(len(S)-1) for q in range(3) for t_ in ((k*4+q,k*4+q+1,k*4+q+4),(k*4+q+1,k*4+q+5,k*4+q+4))]); V=np.array(V); a_,b_,c_=V[F[0]]; F=F[:,::-1] if np.cross(b_-a_,c_-a_)[1]<0 else F; c=V[F].mean(1); nm=np.array([bare(p,q) for p,_,q in c])
                for n_ in sorted(set(nm)): W[n_].add((V,F[nm==n_]),lambda V:hexc('#cdb088')*(1+.10*noise(V[:,0]*.9,V[:,2]*.9)[:,None]),var=0,way=1)
        for Q in mine: WALKS.extend((float(q[0]),float(q[1])) for q in Q); taken.extend((float(q[0]),float(q[1]),-.3) for q in Q[1::2]); done.extend((float(q[0]),float(q[1])) for q in Q[5::2]) if len(Q)>9 else None
        h_=dict(q=mine[0] if mine else None); LATE_=(i,h,h_); done_=LATE_; GARD.append(done_)
    def put(name,f,x,z,ry): m=M((x,ly(x,z)-.02,z),(0,ry,0)); W[far(x,z)].put(f(),m); n[name]+=1
    for i,h,o in GARD: # what stands beside them
        Q=o['q']; kind=h[0]; r=math.hypot(h[1],h[3])
        if Q is None: continue
        S=np.array(Q); b=S[-1]; d=b-S[max(0,len(S)-3)]; d/=np.hypot(*d); side=np.array([-d[1],d[0]]); L=float(np.hypot(*np.diff(S,axis=0).T).sum())
        if kind in ('queenslander','federation','homestead') and L>1.: # where the post is put in: beside the path's end, turned to the road
            f,nm_=(churn,'churn') if kind=='homestead' else (letter,'letter')
            for s_,e in ((1,.55),(-1,.55),(1,1.1),(-1,1.1),(1,.2),(-1,.2)):
                p=b-d*e+side*s_*.92
                if free(*p,.30,road=.15): put(nm_,f,p[0],p[1],math.atan2(d[0],d[1])); SOLID.append(('c',float(p[0]),float(p[1]),.12)); LATE.append((*p,1.0)); taken.append((float(p[0]),float(p[1]),.2)); break
        if L>1.5 and kind!='beach' and i%7 in (0,2,3,5): # a low fence to both sides of the path, along the road: its gate stands always open
            q=-d; g=b+q*min(.70,L*.4); f_=np.array([math.sin(h[4]),math.cos(h[4])]); u=np.array([f_[1],-f_[0]]); ry=h[4]
            for s_ in (1,-1):
                for k in range(3 if r>27 else 2):
                    c=g+u*s_*(1.22+.92+k*1.80); E=[c+u*e for e in (-.9,-.45,0,.45,.9)]; H=[ly(*p) for p in E]
                    if max(H)-min(H)>.24 or not all(free(*p,.28,road=.12) for p in E): break
                    m=M((c[0],min(ly(*c),min(H)+.12)-.02,c[1]),(0,ry,0)); W[far(*c)].put(picket(),m); n['picket']+=1; SOLID.append(('r',float(c[0]),float(c[1]),ry,.90,.06)); taken.append((float(c[0]),float(c[1]),.5)); LATE.append((*c,.7))
    want=0
    for i,h,o in GARD: # washing in the wind behind some of them
        if n['hoist']+n['washing']>=9 or want>i: continue
        x0,x1,z0,z1=PLAN[h[0]]['foot']; name,f,r_=(('hoist',hoist,1.35),('washing',washing,1.0))[(n['hoist']+n['washing'])%2 if h[0]!='terrace' else 1]; X=[(x1+2.7,.2),(x0-2.7,.2),(x1+2.9,-1.4),(x0-2.9,-1.4),((x0+x1)/2,z0-2.4),(x0+.8,z0-2.6),(x1-.8,z0-2.6)]; X=X[i%2:]+X[:i%2]
        for u,v in X:
            x,z=loc(h,u,v); ry=h[4]+(0 if v<z0 else HP if name=='washing' else .5); c,s_=math.cos(ry),math.sin(ry); E=[(x+a*c+b*s_,z-a*s_+b*c) for a,b in ([(q,0) for q in (-1.9,-1,0,1,1.9)] if name=='washing' else [(1.2*math.cos(q),1.2*math.sin(q)) for q in np.arange(8)*TAU/8])]; H=[ly(*p) for p in E]
            if max(H)-min(H)>(.30 if name=='washing' else .55) or not all(free(*p,.55,road=.9) for p in E+[(x,z)]) or math.hypot(x,z)<PLAZA+3: continue
            m=M((x,(min(ly(*E[0]),ly(*E[-1]))+.05 if name=='washing' else ly(x,z))-.02,z),(0,ry,0)); W[far(x,z)].put(f(),m); n[name]+=1; [SOLID.append(('c',float(a),float(b),.06)) for a,b in ([(x-1.8*c,z+1.8*s_),(x+1.8*c,z-1.8*s_)] if name=='washing' else [(x,z)])]; taken+=[(float(a),float(b),.6) for a,b in E]; tk.append((float(x),float(z),0.)); LATE.append((x,z,2.6)); want=i+4; break
    for h in PLACED: # before a door one walks in by no tree stands: the eye comes in behind whoever enters, and saw them through a hole in a crown (30 Dec 2026)
        for f in PLAN[h[0]]['floors'] if h[0] in ('queenslander','homestead') else [(u-.1,u+.1,0,1.5,0,0) for u in (-3.6,0,3.6)] if h[0]=='beach' else ():
            if f[5]<.1: taken+=[(*map(float,loc(h,(f[0]+f[1])/2,f[3]+v)),1.6) for v in (1.8,3.8,5.8)]
    if len(sys.argv)>1 and os.path.isdir(sys.argv[1]): json.dump(STONES,open(os.path.join(sys.argv[1],'stones.json'),'w'),separators=(',',':')) # tests/garden-stones.json: each with the house it belongs to and its seven corners
    print('gardens',n); return LINES
GARD=[]
def layout():
    meta=dict(chim=[],glow=[],bulb=[],boats=[],benches=[],shops=[],doors=[]); sec=lambda x,z,n,o=0:int(((math.atan2(z,x)+PI*3+o)%TAU)//(TAU/n))
    gnd=lambda x,z:'ground%d'%sec(x,z,4,PI/4); near=lambda x,z:'near%d'%sec(x,z,12); bare=lambda x,z:'bare%d'%sec(x,z,8,PI/8); park=lambda x,z:'park%d'%sec(x,z,8,PI/8); far=lambda x,z:(lambda r:'far%d'%(sec(x,z,6) if r<80 else 6+sec(x,z,8)))(math.hypot(x,z)) # small enough to be drawn plainer one by one; fewer since the trees are drawn by themselves (29 Dec)
    def landc(V):
        x,z=V[:,0],V[:,2]; r=np.hypot(x,z); g1,g2,g3,wd,sand=[hexc(c) for c in ('#6a9a4c','#8bb45a','#9cb95c','#4a7a4c','#cbb88c')]; n=noise(x/11,z/11)[:,None]; m=noise(x/37+9,z/37)[:,None]; c=g1*(1-(n+1)/2)+g2*(n+1)/2; c=c*(1-smooth(0,.6,m))+g3*smooth(0,.6,m); w=np.zeros((len(V),1)); c=c*(1-w)+wd*w; e=smooth(74,100,x); s=np.maximum(np.exp(-((z-river(x))/(10.4+6.5*e+1.2*e*noise(x/5,z/5)))**6)*(r>30),np.exp(-((x-86.5)/11.5)**4-((z+48.5)/(8.6+.8*noise(x/3,z/3)))**4)*(z>river(x)))[:,None]; e=np.maximum(e,np.exp(-((x-87)/12)**4-((z+48)/10)**4)); sand=sand*(1-e[:,None])+hexc('#e6d3a2')*e[:,None] # towards the sea the banks turn to beach, and so they do before the beach boxes
        return (c*(1-s)+sand*s)*(1+.10*noise(x/3,z/3)[:,None])
    PAVE=['#cdbdb0','#c0b0a6','#d9cabb','#b5a69f','#d2c0ae']
    def sq(u,v): r=.02+u*(PLAZA+.4); a=v*TAU; x,z=r*math.cos(a),r*math.sin(a); return (x,-.03,z)
    def sqc(V): n=noise(V[:,0]*1.1,V[:,2]*1.1)[:,None]; return hexc('#a4958a')*(1+.10*n)
    V,F=grid(18,56,sq); F=F[:,::-1]; c=V[F].mean(1); nm=np.array([gnd(a,b) for a,_,b in c]); V,F=stream.carve((V,F)); c=V[F].mean(1); nm=np.array([gnd(a,b) for a,_,b in c]); [W[n_].add((V,F[nm==n_]),sqc,var=0) for n_ in sorted(set(nm))] # the same for weak devices: it was there twice
    i=0; r=2.98
    while r<PLAZA-.5:
        s=.74+.018*r; band=5.6<r<6.5 or 11.4<r<12.5; n=max(5,int(TAU*r/(s*1.08))); r+=s/2
        for k in range(n):
            a=(k+R(int(r*50))*1.)/n*TAU+(R(i)-.5)*.04; w=TAU*r/n*.465; d=s*.46; x,z=r*math.cos(a),r*math.sin(a); wet=stream.away(x,z)<1.52; e=[(-.62,-1),(.62,-1),(1,-.6),(1,.6),(.62,1),(-.62,1),(-1,.6),(-1,-.6)]; j=lambda q:.95+.08*R(i*3+q); col=['#eadfd0','#e2d4c2','#f0e6d8'][int(R(i+9)*3)] if band else PAVE[int(R(i+9)*5)]
            top=[(p[0]*w*.86*j(q),.02+.012*R(i+q),p[1]*d*.86*j(q+3)) for q,p in enumerate(e)]; low=[(p[0]*w*j(q),-.04,p[1]*d*j(q+3)) for q,p in enumerate(e)]; V=top+low; F=[(0,q+1,q) for q in range(1,7)]+[t for q in range(8) for t in ((q,(q+1)%8,q+8),((q+1)%8,(q+1)%8+8,q+8))]; m=M((x,0,z),(0,-a+HP,0))
            if wet: i+=1; continue
            W[gnd(x,z)].add((V,F),col,m,var=.09,opt=1); W[gnd(x,z)].add(([(p[0]*1.08,.015,p[2]*1.08) for p in top],[(0,q+1,q) for q in range(1,7)]),col,m,var=.09,lo=1); i+=1
        r+=s/2
    print('stones',i)
    # the kerb, the balustrade over the park, the stairs
    for k in range(96):
        a=(k+.5)/96*TAU; x,z=(PLAZA+.22)*math.cos(a),(PLAZA+.22)*math.sin(a)
        if z<0 and abs(x)<STAIR[0] or stream.away(x,z)<1.7: continue
        W[gnd(x,z)].add(bar(1.13,.42,.24,.05),'#c9bcb4',M((x,-.02,z),(0,-a+HP,0)) @ M((0,0,0),(-HP,0,0)),var=.08)
    lim=.86; L=PLAZA+.05
    for s in (1,-1):
        a0=math.asin((STAIR[0]+.25)/L); st=5; an=[a0+(lim-a0)*k/st for k in range(st+1)]
        for k in range(st): p,q=[(s*L*math.sin(t),-L*math.cos(t)) for t in (an[k],an[k+1])]; W[near(*p)].put(rail(p,q,0,0))
        for t in an: x,z=s*L*math.sin(t),-L*math.cos(t); W[near(x,z)].put(post(),M((x,0,z),(0,s*-t,0)))
        SOLID.append(('rail',s,a0,lim))
        x=s*(STAIR[0]+.25); p,q=(x,STAIR[1]),(x,STAIR[2]); W[near(x,-20)].put(rail(p,q,0,STAIR[3])); W[near(x,-20)].put(post(),M((x,STAIR[3],STAIR[2]))); W[near(x,-20)].put(post(),M((x,0,STAIR[1]))); SOLID.append(('r',x,(STAIR[1]+STAIR[2])/2,0,.26,(STAIR[1]-STAIR[2])/2))
        V=[(x-s*.1,.05,STAIR[1]),(x-s*.1,STAIR[3]+.05,STAIR[2]),(x-s*.1,STAIR[3]-.6,STAIR[2]),(x-s*.1,-3.4,STAIR[1])]; W[near(x,-20)].add((np.array(V)+[s*.2,0,0],[(0,1,2),(0,2,3)] if s<0 else [(0,2,1),(0,3,2)]),DK,var=0)
    ns=13; dz=(STAIR[1]-STAIR[2])/ns
    for k in range(ns):
        y=STAIR[3]*(k+1)/ns; z=STAIR[1]-dz*(k+.5); W['near9' if 0 else near(0.01,-20)].add(box(STAIR[0]*2,.24,dz+.10,.03),['#ddd0c4','#d3c5b9'][k%2],M((0,y+.08,z)),var=.03)
    # the landing at their foot: four slabs let into the grass, and the path begins under them. (Dec 30: the path's round end ran up into the last step, and because the world is round the long step sank five centimetres in its middle: the
    # end showed through it as a black strip. What is wide lies in pieces; tests/village-whole.mjs looks for the black.)
    for k in range(4): w=(STAIR[0]*2+.7)/4; W[near(0.01,-20)].add(box(w-.03,.5,1.25,.035),['#d3c5b9','#ddd0c4','#cbbdb1','#d8cabd'][k],M(((k-1.5)*w,STAIR[3]+.055-.25+.004*(k%2),STAIR[2]-.60)),var=.03)
    # the wall that holds the square up, seen from the park
    n=40; V=[];F=[]
    for k in range(n+1): t=-lim-.12+(2*lim+.24)*k/n; x,z=(PLAZA+.42)*math.sin(t),-(PLAZA+.42)*math.cos(t); V+=[(x,.05,z),(x*1.03,min(-.2,gy(x*1.06,z*1.06))-.4,z*1.03)]
    for k in range(n):
        if abs(V[k*2][0])<STAIR[0]-.2 and abs(V[k*2+2][0])<STAIR[0]-.2: continue
        a=k*2; F+=[(a,a+3,a+1),(a,a+2,a+3)]
    V=np.array(V); W[near(0.01,-19)].add((V,F),'#c0b2aa',var=0)
    # houses round the south, like a horseshoe: the first two one sees coming down the stairs are the Federation house and the Queenslander
    def put_home(kind,x,y,z,ry,at,mir=0,look=None,**o): look=lookless(kind,x,z) if look is None else look; settle(kind,x,y,z,ry,at,meta,look,mir,**o); PLACED.append((kind,x,y,z,ry,mir,look))
    for kind,a,rr,mir,look in (('federation',1.0,25.3,0,0),('queenslander',1.298,25.3,0,0),('terrace',1.905,24.9,0,0)):
        x,z=rr*math.cos(a),rr*math.sin(a); put_home(kind,x,gy(x*.9,z*.9)-.02,z,math.atan2(-x,-z),near(x,z),mir,look,l=1)
    # the houses of the activities: their doors, and a path from the square to each
    def tiles(a):
        ux,uz=math.cos(a),math.sin(a); DOORS_.append((ux,uz))
        for k in range(5):
            for s in (-1,0,1): rr=18.35+k*.80; px,pz=ux*rr-uz*s*.98,uz*rr+ux*s*.98; W[near(px,pz)].add(box(.92,.16,.72,.05),['#e2d4c2','#d2c0ae','#eadfd0'][(k*2+s)%3],M((px,-.03,pz),(0,-a+HP,0)),var=.06)
    def path(id,a,x0,z0,ry,top): tiles(a); meta['doors'].append([id,round(x0,2),round(z0,2),round(ry,3),top])
    for id,a,rr,f in ACTS:
        x,z=rr*math.cos(a),rr*math.sin(a); ry=math.atan2(-x,-z); ACTIVE.append(np.array([(x+u*math.cos(ry)+v*math.sin(ry),z-u*math.sin(ry)+v*math.cos(ry)) for u in np.linspace(-3.9,3.9,20) for v in np.linspace(-3.2,3.2,16)])); W[near(x,z)].put(f(),M((x,-.02,z),(0,ry,0)),dict(paints(2),**dict(showdown=dict(trim='#fbf7ec',stone='#c9c0ba'),impostor=dict(trim='#f0dfc4'),where=dict(trim='#e0a93a'),stamp=dict(trim='#3f6fc4'))[id])); W[near(x,z)].add(lathe([(5.3,-3.5),(5.11,-.17),(5.1,-.06),(0,-.05)],20,(2,)),lambda V:wallcol(V,-.08),M((x,0,z)),var=0); masonry(W[near(x,z)],x,z,-.05,5.12,-3.5,5.32,int(a*100)); SOLID.append(('r',x,z,ry,3.4,2.75 if id!='where' else 2.9)); fit_(id,near(x,z),M((x,-.02,z),(0,ry,0))); path(id,a,(rr-3.9)*math.cos(a),(rr-3.9)*math.sin(a),ry,5.0)
    # the chapel at the west corner, the workshop at the east one
    a=PI+.56; x,z=26.5*math.cos(a),26.5*math.sin(a); ry=math.atan2(-x,-z); cm=M((x,gy(x*.8,z*.8)-.05,z),(0,ry,0),1.2); W[near(x,z)].put(chapel(False),cm,paints(3)); fit_('origin',near(x,z),cm); DISCS.append((x,z,4.85,gy(x*.8,z*.8)+.02)); disc=lathe([(5.2,-4.5),(5.01,-.09),(5.0,.02),(0,.03)],24,(2,)); y_=gy(x*.8,z*.8); W[near(x,z)].add(stream.carve((disc[0]+[x,y_,z],disc[1])),lambda V:wallcol(V,y_),var=0); masonry(W[near(x,z)],x,z,y_+.03,5.02,y_-4.5,5.22,7); SOLID.append(('r',x,z,ry,1.85,1.85)); SOLID.append(('r',x-5.2*math.sin(ry),z-5.2*math.cos(ry),ry,2.75,3.6)); meta['bell']=[round(float(q),3) for q in (cm @ np.array([0,8.72,0,1]))[:3]]; meta['bellry']=ry; path('origin',a,21.6*math.cos(a),21.6*math.sin(a),ry,5.6)
    a=-.62; tiles(a); x,z=24.6*math.cos(a),24.6*math.sin(a); ry=math.atan2(-x,-z); W[near(x,z)].put(workshop(),M((x,0,z),(0,ry,0))); fit_('ride',near(x,z),M((x,0,z),(0,ry,0))); DISCS.append((x,z,5.65,-.02)); disc=lathe([(6.0,-4.5),(5.81,-.13),(5.8,-.02),(0,-.01)],24,(2,)); W[near(x,z)].add(stream.carve((disc[0]+[x,0,z],disc[1])),lambda V:wallcol(V,-.04),var=0); masonry(W[near(x,z)],x,z,-.01,5.82,-4.5,6.02,3); meta['shops'].append(['ride',round(x,2),round(z,2),round(ry,3)]); SOLID.append(('r',x,z,ry,4.3,2.6))
    pl=lambda p,x,z,ry=0,ch=None,tint=None,k=1.,y=None: W[ch or (near(x,z) if math.hypot(x,z)<27 else park(x,z))].put(p,M((x,gy(x,z) if y is None else y,z),(0,ry,0),k),tint)
    for kd,a,c in (('wear',-.13,'#7a4fa0'),('home',PI+.13,'#e0803a')): x,z=14.4*math.cos(a),14.4*math.sin(a); ry=math.atan2(-x,-z); pl(shop(c,kd),x,z,ry,k=1.12); meta['shops'].append([kd,round(x,2),round(z,2),round(ry,3)]); SOLID.append(('r',x,z,ry,2.3,1.25))
    for a,c,g in ((1.06,'#d8503c',0),(PI-1.06,'#46618c',1)): x,z=14.8*math.cos(a),14.8*math.sin(a); ry=math.atan2(-x,-z); pl(stall(c,g),x,z,ry); SOLID.append(('r',x,z,ry,1.9,1.1))
    W['ghost'].put(fountain(),M((0,0,0)));
    x,z=4.1,14.6; pl(well(),x,z,.5); SOLID.append(('c',x,z,1.35)); x,z=-4.3,14.5; pl(cart(),x,z,2.0); SOLID.append(('c',x,z,1.3))
    for a in (.90,PI-.90): x,z=15.6*math.cos(a),15.6*math.sin(a); pl(tree(int(a*9),1.2,0,int(a*7)),x,z,a); W[near(x,z)].add(lathe([(1.05,0),(1.05,.42),(.86,.44),(.84,.34),(0,.34)],16,(1,2,3)),'#d3c5b9',M((x,0,z)),var=0); SOLID.append(('c',x,z,1.1))
    LAMPS=[(8.4,-15.0),(-8.4,-15.0),(9.2,6.2),(-9.2,6.2),(2.9,17.0),(-2.9,17.0)]
    for i,(x,z) in enumerate(LAMPS): pl(lamppost(3.3),x,z,i); meta['glow'].append([x,3.68,z,1.]); SOLID.append(('c',x,z,.52))
    for x,z in ((4.9,7.6),(-4.9,7.6),(8.6,-1.2),(-8.6,-1.2)): ry=math.atan2(-x,-z); pl(bench(),x,z,ry); meta['benches'].append([x,z,round(ry,3)]); SOLID.append(('r',x,z,ry,1.30,.80))
    # strings of lights and pennants from lamp to lamp round the south, high enough to walk under
    def string(a,b,sag,n):
        a,b=np.array(a,float),np.array(b,float); pt=lambda t:a+(b-a)*t-np.array([0,sag*4*t*(1-t),0]); ch=near(*((a+b)/2)[[0,2]]); W[ch].add(tube([pt(t) for t in np.linspace(0,1,13)],.018,4,caps=False),'#4a4456',var=0); d=(b-a)/np.linalg.norm(b-a)
        for k in range(1,n):
            p=pt(k/n)
            if k%2: c=['#ffd76a','#ff9d7a','#9fdcff','#ffe9b0'][k%4]; W[ch].add(ball(.085,6,5),c,M((p[0],p[1]-.11,p[2]),(0,0,0),(1,1.15,1)),glow=(c,2.6,c,.45),var=0); meta['bulb'].append([round(float(p[0]),2),round(float(p[1])-.11,2),round(float(p[2]),2),.42])
            else: q=d*.17; V=[p-q,p+q,p-np.array([0,.44,0])]; c=['#d8503c','#ffd35c','#46618c','#fff3df','#4d8a5a'][(k//2)%5]; [W[ch].add((V,[f]),c,var=0,sway=(float(p[1]),float(p[1])-.4,.35)) for f in ((0,2,1),(0,1,2))]
    MA=[(-16.2,7.8),(16.2,7.8)]
    for i,(x,z) in enumerate(MA):
        b=Piece(); b.add(lathe([(.42,0),(.40,.30),(.17,.42),(.14,3),(.10,8.3)],10,(1,2)),'#7a5236'); b.add(ball(.17,8,6),'#e0a93a',M((0,8.42,0))); pl(b,x,z); SOLID.append(('c',x,z,.45))
    top=lambda i:(LAMPS[i][0],3.95,LAMPS[i][1]); mt=[(x,8.0,z) for x,z in MA]
    for s,l,m_ in ((1,2,1),(-1,3,0)): string(mt[m_],top(l),.35,10)
    string(mt[0],top(5),.5,14); string(mt[1],top(4),.5,14); string(mt[0],mt[1],1.7,30)
    # flowers at the feet of the walls, in pots on the balustrade
    TF=[(np.array([(math.cos(q)*.05,0,math.sin(q)*.05),(math.cos(q+2)*.05,0,math.sin(q+2)*.05),(math.cos(q)*.16,.30+.08*(q%2),math.sin(q)*.16)]),[(0,1,2),(0,2,1)]) for q in (0,1.3,2.5,3.7,5)]
    def bloom(put,h,c,i): # a flower: a thin green stem with a leaf, five petals and a yellow heart, the same on every device. (30 Dec 2026, "thick black, jagged stems": on weak devices the stem was one leaf of two faces on the same points, so it lay in its own shade; on strong ones there was none at all)
        lean=.10*(R(i+31)-.5); at=lambda y:lean*(y/h)**2; V,F=lathe([(.017,-.03),(.011,h)],3); V=np.array(V,float); V[:,0]+=at(np.clip(V[:,1],0,h)); put((V,F),'#5c9a48',dict(sway=(0,.35,.05)))
        L=np.array([(0,.06,.008),(.055,.17,.035),(.13,.235,0),(.050,.155,-.035)]); put((np.concatenate([L,L-[0,.004,0]]),[(0,1,2),(0,2,3),(4,6,5),(4,7,6)]),'#74b257',dict(sway=(0,.35,.05)))
        t=.55+.35*R(i+17); T_=lambda P:[(o+x*math.cos(t)+y*math.sin(t),h+y*math.cos(t)-x*math.sin(t),z) for x,y,z in P]; o=at(h) # its face leans over, so one sees it from beside too
        U=[(math.cos(q*PI/5)*(.055 if q%2 else .118),.012 if q%2 else .046,math.sin(q*PI/5)*(.055 if q%2 else .118)) for q in range(10)]; dk='#%02x%02x%02x'%tuple(int(int(c[a:a+2],16)*.80) for a in (1,3,5))
        put((T_(U+[(0,.004,0)]),[(10,(q+1)%10,q) for q in range(10)]),c,dict(sway=(0,.35,.05))); put((T_([(x,y-.003,z) for x,y,z in U]+[(0,-.022,0)]),[(10,q,(q+1)%10) for q in range(10)]),dk,dict(sway=(0,.35,.05))); put((T_([(math.cos(q*TAU/5)*.040,.012,math.sin(q*TAU/5)*.040) for q in range(5)]+[(0,.040,0)]),[(5,(q+1)%5,q) for q in range(5)]),'#f6c440' if c!='#ffd35c' else '#e2913a',dict(sway=(0,.35,.05)))
    def inside(x,z): # in a house, a stone, a trunk: what grows there nobody sees, or it comes out through the wall
        for q in SOLID:
            if q[0]=='c' and math.hypot(x-q[1],z-q[2])<q[3]+.12: return True
            if q[0]=='r': a,b=x-q[1],z-q[2]; c,e=math.cos(q[3]),math.sin(q[3]); 
            if q[0]=='r' and abs(a*c-b*e)<q[4]+.15 and abs(a*e+b*c)<q[5]+.15: return True
        if any(math.hypot(x-a,z-b)<.62 for a,b in WALKS): return True # on a garden path
        for kd,a,_,b,ry,mir in HOMES: # their steps and pots
            P_=PLAN[kd]; c,e=math.cos(ry),math.sin(ry); u=((x-a)*c-(z-b)*e)*(-1 if mir else 1); v=(x-a)*e+(z-b)*c
            if P_['foot'][0]-.3<u<P_['foot'][1]+.3 and P_['foot'][2]-.5<v<P_['front']+.35: return True
        if any(n_=='bush_' and math.hypot(x-m_[0,3],z-m_[2,3])<.62*math.hypot(m_[0,0],m_[2,0]) for n_,_,m_ in THINGS): return True # a flower in the dark of a bush is black
        return any(math.hypot(x-q[0],z-q[1])<q[2]+.12 for q in DISCS)
    GREEN=[] # grass and flowers come last, when it is known what stands there
    def tuft(*a): GREEN.append(a)
    def tuft_(x,z,ch,i,k=1.):
        if inside(x,z): return
        if stream.away(x,z)<(2.35 if math.hypot(x,z)<22 else 3.6): return # on the bank the land falls away under it
        m=M((x,gy(x,z),z),(0,i,0),(.8+R(i+2)*.7)*k)
        for q in TF: W[ch].add(q,['#7fb45a','#93c266','#6fa652'][i%3],m,opt=i%2,low=(0,.3,.8),sway=(0,.35,.05))
        if i%2: bloom(lambda g,c,o:W[ch].add(g,c,m,var=0,**o),.30+.09*R(i+8),['#ff7f9f','#ffd35c','#ffffff','#b58af0','#ff9a5a'][i%5],i)
    for i in range(150):
        a=-.4+R(i)*(PI+.8); r=18.5+R(i+500)*2.6; x,z=r*math.cos(a),r*math.sin(a)
        if offroad(x,z)>1.9 and all(x*ux+z*uz<0 or abs(-x*uz+z*ux)>1.9 for ux,uz in DOORS_): tuft(x,z,near(x,z),i)
    for s in (1,-1):
        for t in (.50,.68): x,z=s*L*math.sin(t+.03),-L*math.cos(t+.03); W[near(x,z)].add(lathe([(.16,1.0),(.26,1.3),(0,1.28)],10,(1,)),'#c8744a',M((x,0,z))); [W[near(x,z)].add(ball(.13,6,4),['#ff6f91','#ffd35c','#ffffff'][q%3],M((x+math.cos(q*1.26)*.16,1.42+.05*(q%2),z+math.sin(q*1.26)*.16))) for q in range(5)]
    # ---- the bare land, seen from the first picture on ----
    rs=[PLAZA+.1]
    while rs[-1]<EDGE+2: rs.append(min(EDGE+2.01,rs[-1]+max(.8,(rs[-1]-12)*.075)))
    nr=len(rs)-1; na=144; V=[]
    for r in rs:
        for k in range(na): a=TAU*k/na; x,z=r*math.cos(a),r*math.sin(a); st=abs(x)<STAIR[0]+.2 and STAIR[2]+.4<z<STAIR[1]+1; V.append((x,gy(x,z)-(.06 if r<18 else .35 if st else 0),z))
    V=np.array(V); F=np.array([t for i in range(nr) for k in range(na) for a,b in ((i*na+k,i*na+(k+1)%na),) for t in ((a,b,a+na),(b,b+na,a+na))]); c=V[F].mean(1); nm=np.array([bare(a,b) for a,_,b in c])
    land=(V,F)
    over=[]
    for ri in (0,4): d,k=stream.near(RC[ri][:,0],RC[ri][:,1]); over.append(tuple(RC[ri][int(d.argmin())]))
    stream.grade(gy,WATER,over); V,F=stream.carve(land); c=V[F].mean(1); nm=np.array([bare(a,b) for a,_,b in c]) # all of it at once, or the pieces wouldn't meet where they were made finer
    for n_ in sorted(set(nm)): W[n_].add((V,F[nm==n_]),landc,var=0)
    for ri,P in enumerate(RC):
        P=P[np.hypot(P[:,0],P[:,1])>(PLAZA+.3 if ri else 26.7)]; n=len(P); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); V=[]; hw=1.9 if ri<4 else 1.2
        for i in range(n):
            d=np.array([-t[i,1],t[i,0]]); r=np.hypot(*P[i])
            for q,s in enumerate((-1,-.45,.45,1)): p=P[i]+d*s*(hw+.12*(R(i*4+q+ri)-.5)); V.append((p[0],gy(*p)+(.06+min(r,130)*.0024)*(1 if abs(s)<1 else .2)*(min(1,.15+max(0,r-27.2)/2) if ri==0 else 1),p[1]))
        F=np.array([t_ for i in range(n-1) for q in range(3) for t_ in ((i*4+q,i*4+q+1,i*4+q+4),(i*4+q+1,i*4+q+5,i*4+q+4))]); V=np.array(V); cz=V[F].mean(1)
        if ri==0:
            F=F[(cz[:,2]>-50.5)|(cz[:,2]<-76)]; cz=V[F].mean(1) # it begins under the landing at the foot of the stairs
        nm=np.array([bare(a,b) for a,_,b in cz])
        for n_ in sorted(set(nm)): W[n_].add(stream.carve((V,F[nm==n_])),lambda V:hexc('#d2b88f')*(1+.10*noise(V[:,0]*.9,V[:,2]*.9)[:,None]),var=0)
    for u,v,R_ in ((-3.2,4.5,2.7),(-12.4,4.6,1.5),(13.7,4.7,1.5)): # where the way comes down into the yard it widens, and the yard's two ends are round
        cx,cz_=hb(u,v); Q=[(cx,cz_)]+[(cx+R_*(1+.05*math.sin(a*3+u))*math.sin(a),cz_+R_*(1+.05*math.sin(a*3+u))*math.cos(a)) for a in np.arange(20)/20*TAU]; W[bare(cx,cz_)].add(([(a,gy(a,b)+.036,b) for a,b in Q],[(0,i+1,(i+1)%20+1) for i in range(20)]),lambda V:hexc('#d2b88f')*(1+.10*noise(V[:,0]*.9,V[:,2]*.9)[:,None]),var=0)
    # the river through the middle: its bridges, then its bed. Two on the square, one below the stairs, one on the way to the mill
    part=lambda x,z:gnd(x,z) if math.hypot(x,z)<PLAZA+.8 else near(x,z) if math.hypot(x,z)<24 else bare(x,z) # there from the first picture on: without it one would look through the land
    for x in (-5.,5.): z=float(stream.P[np.argmin(np.abs(stream.P[:,0]-x)+(np.abs(stream.P[:,1]+6)>2)*99),1]); stream.bridge(W,part,box,x,z,PI,2.35,1.55,.44,0.,0.)
    for ri,wide in ((0,1.85),(4,1.6)):
        d,k=stream.near(RC[ri][:,0],RC[ri][:,1]); i=int(d.argmin()); (x,z),t=RC[ri][i],RC[ri][min(i+1,len(RC[ri])-1)]-RC[ri][i-1]; q=math.atan2(t[0],t[1]); f=(math.sin(q),math.cos(q)); n_=stream.T[k[i]]; half=(float(stream.CUT[k[i]])+.75)/max(.6,abs(f[0]*n_[1]-f[1]*n_[0])); ends=[gy(x+f[0]*half*e,z+f[1]*half*e)+.10 for e in (-1,1)]; stream.bridge(W,part,box,float(x),float(z),q,half,wide,.40,*ends)
    meta['stream'],_=stream.lay(W,part,land,WATER,landc,None,bar,box,R); print('the river through the middle',stream.S[-1],'m, bridges',[[round(float(v),2) for v in b] for b in stream.BRIDGES])
    bx=9.5; bz=float(river(bx)); BY=gy(bx,bz+14.5)+.12; W[bare(bx,bz)].put(bridge_(),M((bx,BY,bz),(0,-.02,0),(1.3,1.15,1.3))); meta['glow']+=[[round(bx+s*1.95,2),round(BY+1.75,2),round(bz+e*14.3,2),.9] for s in (1,-1) for e in (1,-1)]; meta['bridge']=[bx,bz,round(BY,3)]
    mm=M((-50,gy(-50,-40)-.1,-40),(0,.85,0),1.45); W[bare(-50,-40)].put(mill(),mm,paints(1)); q=mm @ np.array([0,7.75,2.75,1]); meta['mill']=[round(float(v),3) for v in q[:3]]+[.85,1.45]; SOLID.append(('c',-50,-40,4))
    W[bare(30,-90)].put(castle(),M((30,gy(30,-90)-.4,-90),(0,.12,0),.92))
    fc=['#dcc766','#a3c15c','#c0cc68','#e8d277','#86ad54','#cdb05a','#a7bb66','#ba9a5c']; rects=[]
    def cut(x0,z0,x1,z1,i):
        w,d=x1-x0,z1-z0
        if max(w,d)<19+R(i)*14 or i>10**7: rects.append((x0,z0,x1,z1,i)); return
        k=.36+.28*R(i*3+1)
        if w>d*(.8+.4*R(i+2)): cut(x0,z0,x0+w*k,z1,i*2); cut(x0+w*k,z0,x1,z1,i*2+1)
        else: cut(x0,z0,x1,z0+d*k,i*2); cut(x0,z0+d*k,x1,z1,i*2+1)
    cut(-215,-215,215,215,1); wx=lambda a,b:(a*.94+b*.30+11*float(noise(b/46,a/71+3)),b*.95-a*.22+11*float(noise(a/50+8,b/60))); taken=[hb(u,v)+(5.5,) for u in (-13,-7,0,7,13,18) for v in (2,7)]
    W['water'].add(grid(96,4,lambda u,v:(-104+u*208,WATER,float(river(-104+u*208))+(v-.5)*(-24))),'#4f9dbd',var=0)
    # ---- the park and the streets: they come second ----
    x,z=-17,-39.5; pl(pavilion(),x,z,ch=park(x,z),y=gy(x,z)+.1); meta['pavilion']=[x,z]; [SOLID.append(('c',x+2.35*math.cos((k+.5)/8*TAU),z+2.35*math.sin((k+.5)/8*TAU),.2)) for k in range(8)]
    jx=24.; jz=float(river(jx))+10.2; jz+=2.6; W[park(jx,jz)].put(jetty(11.1),M((jx,WATER+.55,jz))); meta['jetty']=[jx,round(jz,2),round(WATER+.55,2),11.1] # from the bank on, so that one can walk onto it
    # no boats here: those one can rent lie on both sides of it (waterside.js)
    def clear(x,z,d): return all(math.hypot(x-(jx),z-(jz-5.6))>6+d and math.hypot(x+17,z+39.5)>4+d and math.hypot(x-a,z-b)>e+d for a,b,e in [(0,-21,8)]+taken)
    # the harbour's own things (harbour3d.js draws them, tools/painted/harbour.py made them): where each stands, along the quay, onto the land, turned; and what stops one there
    global HARBOUR; HARBOUR=[['quay',0,0,0],['boathouse',16.2,4.7,-PI/2],['signpost',-6.4,3.3,0],['buoy',-9.4,3.2,0],['buoy',9.0,3.2,0],['bundle',10.6,6.9,.12],['bundle',-10.4,7.7,2.9]]+[['flagpole',u,v,0] for u,v in ((-13.1,6.5),(-4.6,7.4),(4.6,7.4),(13.5,3.1))]
    meta['harbour']=dict(at=[HX,HZ,HQ,round(QUAY,2)],long=27,deep=2.6,yard=round(QUAY-.05,2),things=[[n,round(hb(u,v)[0],2),round(QUAY if n=='quay' else gy(*hb(u,v)),2),round(hb(u,v)[1],2),round(HQ+q,3)] for n,u,v,q in HARBOUR])
    for n,u,v,q in HARBOUR:
        if n=='boathouse': [SOLID.append(('r',*hb(u+a,v+b),HQ,w,d)) for a,b,w,d in ((1.70,0,.12,2.45),(0,2.35,1.85,.12),(0,-2.35,1.85,.12),(-1.72,1.72,.14,.62),(-1.72,-1.72,.14,.62))]
        elif n=='bundle': SOLID.append(('r',*hb(u+(.2 if q<1 else -.2),v),HQ+q,1.05,.34))
        elif n!='quay': SOLID.append(('c',*hb(u,v),.12))
    for u in (-13.05,-9.5,-5.55,-1.85,1.85,5.55,9.5,13.05): SOLID.append(('c',*hb(u,.30),-.10)) # its bollards
    # (benches and lamps of the park stand on dry ground: river(x)+13 at least)
    LT=['#f4b8cc','#f7c8d6']; nt=0
    PB,PL=((-9,-44.6),(1.5,-44.9),(16,-40.6),(-26,-38.4),(31,-37.6)),((3.4,-30),(-1.8,-38.4),(3.2,-46),(14.8,-42.2),(-12,-48.6),(-22,-45.4),(21.3,-39.6),(34,-38.8),(49.6,-36.2),hb(-11.6,3.2),hb(-1.2,6.8),hb(5.2,3.2),hb(13.2,7.4)) # benches and lamps: a tree stood on a bench
    for i in range(400): # trees of the park, in loose groups
        a=-PI*(.08+.84*R(i+3)); r=27+R(i+40)*30; x,z=r*math.cos(a),r*math.sin(a)
        if nt>34 or min(math.hypot(x-a,z-c) for a,c in PB+PL)<2.9 or stream.away(x,z)<5.2 or min(math.hypot(x-a,z-b) for a,b in TREES12)<5.5 or z<float(river(x))+12.5 or offroad(x,z)<2.6 or not clear(x,z,1.2) or (abs(x)<9 and z>-46) or math.hypot(x+50,z+40)<8: continue
        t=tree(i,1.05+.45*R(i+5),1 if R(i)>.4 else 0,i%5); 
        if R(i+61)<.30: t=Piece([(v,f,(leafcol(LT[i%2],1.12) if callable(c_) else c_),o) for v,f,c_,o in t]); t.ghost=('tree',(i,1.05+.45*R(i+5),0,7+i%2))
        pl(t,x,z,i,ch=park(x,z)); taken.append((x,z,3.4)); SOLID.append(('c',x,z,.5)); nt+=1
    print('trees near benches',[(round(a),round(b),[round(math.hypot(a-p,b-q),1) for p,q,e in taken if math.hypot(a-p,b-q)<3]) for a,b in ((16,-40.6),(31,-37.6),(12.4,-41.2),(34,-38.8),(21.3,-39.6))])
    for i,(x,z) in enumerate(PB): pl(bench(),x,z,PI,ch=park(x,z)); meta['benches'].append([x,z,3.142]); SOLID.append(('r',x,z,PI,1.30,.80)); taken.append((x,z,1.5))
    for i,(x,z) in enumerate(PL): pl(lamppost(2.9),x,z,i,ch=park(x,z)); meta['glow'].append([x,round(gy(x,z)+3.28,2),z,.85]); SOLID.append(('c',x,z,.48))
    for i in range(900):
        a=-PI*(.06+.88*R(i+13)); r=25+R(i+240)**.8*32; x,z=r*math.cos(a),r*math.sin(a)
        if z>float(river(x))+10.8 and offroad(x,z)>1.6 and not (abs(x)<7 and z>-27) and math.hypot(x+17,z+39.5)>3.3 and noise(x/5,z/5)>-.25: tuft(x,z,park(x,z),i,1.25)
    for i in range(26): # rushes and stones at the water's edge
        for s in (1,-1) if i<23 else (-1,): x=-46+i*3.8+R(i)*2; z=float(river(x))+s*(9.6+R(i+9)*.7); stream.away(x,z)<3 or SOLID.append(('c',x,z,(.34+.3*R(i+s))*1.15)) or W[park(x,z)].put(rock_(.34+.3*R(i+s),['#b8b0ac','#a49c9a','#c9c1bb'][i%3]),M((x,WATER+.02,z),(0,i,0),(1.2,1,.95))) if abs(x-bx)>4 and math.hypot(x-jx,z-jz)>3 else 0
    x,z=85.3,-43.6; put_home('beach',x,gy(x,z-1.4)+.02,z,PI,far(x,z)); tk0=[(x+u,z,2.4) for u in (-3.6,-1.2,1.2,3.6)] # the beach boxes on the sand beside the harbour, their doors to the water. (Until 30 Dec they stood where the mill's deck is built later, and went as soon as it came)
    tk=tk0; KINDS=['federation','terrace','queenslander','townhouse','federation','homestead','queenslander','townhouse']; ci=0
    def other(x,z,k,no=()): # a kind no house close by has
        near_={h[0] for h in PLACED if math.hypot(h[1]-x,h[3]-z)<13}; return [q for q in KINDS[k%8:]+KINDS[:k%8] if q not in near_ and q not in no]
    back=1.
    for ri in (3,1,2): # the streets: each house looks at its road over a small garden (gardens())
        P=RC[ri]; s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]); at=lambda q:np.array([np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])])
        for sd in (1,-1):
            q=13.
            while q<50:
                done=False
                for kind in dict.fromkeys(other(*at(q),ci)):
                    p=at(q+PLAN[kind]['side']); d=at(q+PLAN[kind]['side']+.6)-p; d/=np.hypot(*d); o=np.array([-d[1],d[0]])*sd; x,z=p+o*(PLAN[kind]['front']+(3.0+1.1*R(ci+3))*back); ry=math.atan2(-o[0],-o[1]); mir=ci%2; y=fits(kind,mir,x,z,ry,gy)
                    if y is None: continue
                    put_home(kind,x,y,z,ry,park(x,z),mir,chim=1 if q<30 else 0); tk+=[(*c_,.6) for c_ in corners(kind,mir,x,z,ry)]+[(x,z,3.4)]; taken.append((x,z,PLAN[kind]['side']+.6)); q+=2*PLAN[kind]['side']+1.0; done=True; break
                ci+=1
                if not done: q+=1.2
        for k in range(0,6,2): # a lamp beside the road, on whichever side no house is close (29 Dec 2026: two stood in the middle of it)
                side=lambda t:(lambda q,d:(q,d/np.hypot(*d)))(at(t),at(t+.5)-at(t)); x,z=max((q+np.array([-d[1],d[0]])*sd_*2.45 for dt in (0,.7,-.7,1.4,-1.4,2.1,-2.1,2.8,-2.8) for q,d in [side(12+k*6.+2.6+dt)] for sd_ in ((1,-1) if k%4==0 else (-1,1))),key=lambda c:min([2.4 if stream.away(*c)>2 else 0,offroad(*c)]+[math.hypot(c[0]-a,c[1]-b)-e for a,b,e in tk]+[math.hypot(c[0]-h_[1]-math.sin(h_[4])*(PLAN[h_[0]]['front']+.4),c[1]-h_[3]-math.cos(h_[4])*(PLAN[h_[0]]['front']+.4))-1.9 for h_ in PLACED])); W[park(x,z)].put(lamppost(2.9),M((x,gy(x,z),z))); meta['glow'].append([round(x,2),round(gy(x,z)+3.28,2),round(z,2),.8]); SOLID.append(('c',x,z,.48))
    n=0
    for i in range(160): # and between the streets, wherever there is room, turned to the square
        a=.05+R(i+800)*(PI-.1); r=34+R(i+900)*17; x,z=r*math.cos(a),r*math.sin(a); L_=other(x,z,i,('terrace','townhouse'))
        if n>=11 or not L_: continue
        kind=L_[0]; ry=math.atan2(-x,-z)+(R(i)-.5)*.9; y=fits(kind,i%2,x,z,ry,gy,3.2)
        if y is None: continue
        put_home(kind,x,y,z,ry,far(x,z),i%2,chim=0); tk+=[(*c_,.6) for c_ in corners(kind,i%2,x,z,ry)]+[(x,z,3.4)]; taken.append((x,z,PLAN[kind]['side']+.6)); n+=1
    print('houses in the village',len(PLACED))
    # ---- farms, hedges, woods: they come last ----
    C_=.5; gx_=np.arange(-114,114.01,C_); X_,Z_=np.meshgrid(gx_,gx_); LD=drawn(X_,Z_,C_); LD=np.where(LD<-90,np.array(ground(X_,Z_)),LD) # the land as it is drawn: what stands on it stands on that
    def ly(x,z): u=min(len(gx_)-1.001,max(0,(x+114)/C_)); v=min(len(gx_)-1.001,max(0,(z+114)/C_)); i,j=int(u),int(v); u-=i; v-=j; return float((LD[j,i]*(1-u)+LD[j,i+1]*u)*(1-v)+(LD[j+1,i]*(1-u)+LD[j+1,i+1]*u)*v)
    global LY; LY=ly # for trees.py
    foot=lambda x,z,r:min(ly(x+r*math.cos(q),z+r*math.sin(q)) for q in (0,1.57,3.14,4.71))
    away_=lambda x,z:min(math.hypot(x+50,z+40)-10,math.hypot(x-30,z+90)-14,stream.away(x,z)-3,abs(z-float(river(x)))-11.5); homes=[]
    for i,(x0,z0) in enumerate([(-62,-84),(64,-80),(-84,20),(78,38),(-48,74),(40,84),(-22,-92)]):
        n=0
        for k in range(70):
            if n>=(4,5)[i%2]: break
            x,z=x0+(R(i*41+k)-.5)*32,z0+(R(i*37+k+40)-.5)*26
            if abs(z-river(x))<17 or offroad(x,z)<5.5 or math.hypot(x,z)>EDGE-14 or away_(x,z)<3 or any(math.hypot(x-p,z-q)<10.5 for p,q in homes) or any(math.hypot(x-p,z-q)<3.4+e for p,q,e in taken+tk): continue
            q=ROADPTS[np.argmin(np.hypot(ROADPTS[:,0]-x,ROADPTS[:,1]-z))]; ry=math.atan2(q[0]-x,q[1]-z)+(R(k+i)-.5)*.6; L_=[h for h in ('homestead','queenslander','federation','homestead','queenslander')[(n+i)%5:]+('homestead','queenslander','federation')[:(n+i)%5] if h not in {g[0] for g in PLACED if math.hypot(g[1]-x,g[3]-z)<14}]; kind=L_[0] if L_ else 'homestead'; y=fits(kind,k%2,x,z,ry,ly,3.)
            if y is None: continue
            put_home(kind,x,y,z,ry,far(x,z),k%2,chim=0); homes.append((x,z)); taken.append((x,z,PLAN[kind]['side']+.8)); n+=1
            for j,(e,p) in enumerate(((6.6,log_(k)),(-6.0,bush_(k,1.3)),(-5.6,bush_(k+1,1.0)))): a=x+e*math.cos(ry)+(.6-j*.9)*math.sin(ry),z-e*math.sin(ry)+(.6-j*.9)*math.cos(ry); offroad(*a)>2.6 and (W[far(*a)].put(p,M((a[0],ly(*a)-.03,a[1]),(0,ry+j,0))),SOLID.append(('c',float(a[0]),float(a[1]),(.8,.42,.36)[j])))
    meta['garden']=gardens(ly,taken,tk,lambda x,z:bare(x,z),lambda x,z:near(x,z) if math.hypot(x,z)<27 else far(x,z))
    print('houses out there',len(homes)); okf=lambda x,z:all(abs(x-p)>1.7 or abs(z-q)>1.7 for p,q in WALKS) and 55<math.hypot(x,z)<EDGE-15 and offroad(x,z)>3.6 and away_(x,z)>4 and all(math.hypot(x-p,z-q)>5.2 for p,q in homes) and all(math.hypot(x-p,z-q)>4.4 for p,q,e in tk) and all(math.hypot(x-p,z-q)>4.5 for p,q in TREES12); crops=[]; plots=[]
    for x0,z0,x1,z1,i in rects:
        x,z=wx((x0+x1)/2,(z0+z1)/2); r=math.hypot(x,z)
        if not 52<r<EDGE-8 or abs(z-river(x))<19 or (z>-60 and abs(x)<52 and z<0) or noise(x/52+5,z/52+2)>.22 or R(i+77)<.16: continue
        f=lambda u,v:wx(x0+.9+u*(x1-x0-1.8),z0+.9+v*(z1-z0-1.8)); kd=i%4; a,b=x1-x0,z1-z0; nr=max(3,int(b/1.25)); nl=max(3,int(a/1.7)); earth=['#a5794e','#c9a556','#8f7a4a',None][kd]
        if earth is None: # a meadow: nothing laid over it, a few haycocks and flowers
            for k in range(3+i%3):
                p=f(.18+.64*R(i+k),.2+.6*R(i*3+k)); 
                if okf(*p): W[far(*p)].add(lathe([(.95,-.35),(1.02,.45),(.72,1.15),(.26,1.62),(0,1.70)],9),['#e2c46c','#d8b85c'][k%2],M((p[0],ly(*p),p[1]),(0,k,0)),low=(-.2,1.2,.78)); SOLID.append(('c',*p,.95)); taken.append((*p,1.4))
            continue
        good=np.array([[okf(*f((u+.5)/nl,(v+.5)/nr)) for u in range(nl)] for v in range(nr)])
        for _ in range(4): # no single patches and no teeth: a cell stays only between others
            g_=np.pad(good,1); good=good&((g_[1:-1,:-2]|g_[1:-1,2:])&(g_[:-2,1:-1]|g_[2:,1:-1]))&((g_[1:-1,:-2].astype(int)+g_[1:-1,2:]+g_[:-2,1:-1]+g_[2:,1:-1])>1)
        if good.mean()<.35: continue
        crops.append((x,z)); plots+=[f((u+.5)/nl,(v+.5)/nr) for u in range(nl) for v in range(nr) if good[v,u]]; fl=grid(nl,nr,lambda u,v:(lambda p,j:(p[0]+.35*(j-.5),ly(*p)+.05,p[1]+.35*(.5-j)))(f(u,v),R(u*31+v*57+i))); FF=np.array([t for u in range(nl) for v in range(nr) if good[v,u] for t in ((u*(nr+1)+v,(u+1)*(nr+1)+v,(u+1)*(nr+1)+v+1),(u*(nr+1)+v,(u+1)*(nr+1)+v+1,u*(nr+1)+v+1))]).reshape(-1,3); V=fl[0]; a_,b_,c_=V[FF[0]]; FF=FF[:,::-1] if np.cross(b_-a_,c_-a_)[1]<0 else FF; c=V[FF].mean(1); nm=np.array([far(p,q) for p,_,q in c]); [W[n_].add((V,FF[nm==n_]),lambda V,e=hexc(earth):e*(1+.18*noise(V[:,0]*.9,V[:,2]*.9)[:,None]),var=.03) for n_ in sorted(set(nm))]
        hh,ww,cl=((.17,.30,'#b98a5a'),(.52,.27,'#edc766'),(.30,.24,'#79ad4c'))[kd]
        for v in range(nr): # row beside row
            V=[];F=[];last=False
            for u in range(nl+1):
                p,q=np.array(f(u/nl,(v+.5)/nr)),np.array(f(u/nl,(v+.5)/nr+.02)); d=q-p; d/=np.hypot(*d); j=R(u*3+v*11+i); y=ly(*p); on=good[v,min(u,nl-1)] or (u and good[v,u-1]); e=.12 if (u in (0,nl) or not (good[v,u] and good[v,u-1])) else 1; k=len(V); V+=[(p[0]-d[0]*ww,ly(*(p-d*ww))+.02,p[1]-d[1]*ww),(p[0]+d[0]*.10*(j-.5),y+.05+hh*e*(.82+.36*j),p[1]+d[1]*.10*(j-.5)),(p[0]+d[0]*ww,ly(*(p+d*ww))+.02,p[1]+d[1]*ww)]
                if u and good[v,u-1]: F+=[(k-3,k,k+1),(k-3,k+1,k-2),(k-2,k+1,k+2),(k-2,k+2,k-1)]
            if not F: continue
            if kd: # what grows on it: leaves to either side, or ears of wheat; seen from close by only
                LV=[];LF=[]; ln=math.hypot(*(np.array(f(1,0))-f(0,0))); ns=int(ln/(.42 if kd==2 else .34))
                for w_ in range(ns):
                    t=(w_+.5)/ns; u=min(nl-1,int(t*nl))
                    if not good[v,u] or .04>t or t>.96: continue
                    p=np.array(f(t,(v+.5)/nr)); q=np.array(f(t,(v+.5)/nr+.02)); d=q-p; d/=np.hypot(*d); l_=np.array([-d[1],d[0]]); y=ly(*p)+.05; j=R(w_*3+v*17+i); e0,e1=[.12 if q in (0,nl) or not (good[v,min(q,nl-1)] and good[v,q-1]) else 1 for q in (u,u+1)]; e_=e0+(e1-e0)*(t*nl-u); j2=R(w_*7+v*5+i+9)
                    for sd in ((1,-1) if kd==2 else (1 if j>.5 else -1,)):
                        k=len(LV); r_=(.30+.16*j) if kd==2 else (.05+.16*j); h_=(.36+.16*j2) if kd==2 else (.86+.28*j2); b_=(.10,.13) if kd==2 else (.02,.05); o=l_*(j2-.5)*.25
                        c0=p+d*sd*b_[0]+o; tip=p+d*sd*r_+o+l_*.12*(j-.5); LV+=[(c0[0]-l_[0]*b_[1],y+hh*.62*e_,c0[1]-l_[1]*b_[1]),(c0[0]+l_[0]*b_[1],y+hh*.62*e_,c0[1]+l_[1]*b_[1]),(tip[0],y+h_*.9,tip[1])]; LF+=[(k,k+1,k+2),(k,k+2,k+1)]
                if LF: mv=LV[len(LV)//2]; W[far(mv[0],mv[2])].add((np.array(LV),LF),lambda V,c=hexc(('#f2cf72','#8cc058')[kd-1]):c*(.86+.3*np.array([1.,.35,.8]*(len(V)//3))[:,None]),var=.05,opt=1,sway=(-9,-8,.06))
            V=np.array(V); a_,b_,c_=V[list(F[0])]; F=[t[::-1] for t in F] if np.cross(b_-a_,c_-a_)[1]<0 else F; mid=V[F[len(F)//2][0]]; W[far(mid[0],mid[2])].add((V,F),lambda V,c=hexc(cl),h=hh:c*np.array([1.10 if p[1]-ly(p[0],p[2])>h*.4 else .66 for p in V])[:,None]*(1+.12*noise(V[:,0]*2,V[:,2]*2)[:,None]),var=.06,**(dict(sway=(-9,-8,.05)) if kd==1 else {}),**(dict(opt=1) if v%2 else {}))
        for q,((u0,v0),(u1,v1)) in enumerate((((-.02,-.04),(1.02,-.04)),((-.03,-.03),(-.03,1.03)))): # a hedge beside it, with gaps to go through
            if R(i*3+q)<.40: continue
            L=math.hypot(*(np.array(f(u1,v1))-f(u0,v0))); n=max(4,int(L/1.35)); run=[]
            for k in range(n+1):
                p=f(u0+(u1-u0)*k/n,v0+(v1-v0)*k/n); ok=okf(*p) and not .42<k/n<.58
                if ok: run.append(p)
                if (not ok or k==n) and run:
                    if len(run)>3: c=run[len(run)//2]; W[far(*c)].put(hedge_(run,ly)); taken+=[(*p_,1.0) for p_ in run[::2]]
                    run=[]
    plots=np.array(plots); tilled=lambda x,z,e=.0:bool((np.hypot(plots[:,0]-x,plots[:,1]-z)<1.25+e).any())
    print('fields',len(crops)); nt=0; stand=[(a,b) for a,b,e in taken if 0]
    for i in range(5200):
        a=R(i+3)*TAU; r=34+(R(i+7001)**.62)*(EDGE-39); x,z=r*math.cos(a),r*math.sin(a); f=float(noise(x/52+5,z/52+2)); wood=f>.18
        if min(math.hypot(x-a,z-b) for a,b in TREES12)<5.5 or offroad(x,z)<3.4 or away_(x,z)<2 or (r<58 and z<-12) or any(math.hypot(x-p,z-q)<1.9+e for p,q,e in taken) or any(math.hypot(x-p,z-q)<2.6+e for p,q,e in tk) or 103<r<107.5: continue
        if not wood and R(i+11)>(.30 if r<60 else .07): continue
        if tilled(x,z,.5): continue
        if any((x-p)**2+(z-q)**2<e for p,q,e in stand): continue
        if nt>470: break
        k=1.05+R(i+5)*.75; pn=noise(x/30,z/30)>.05; stand.append((x,z,(2.6+.9*k)**2 if pn else (2.3+.9*k)**2)); y=foot(x,z,.3*k)+.02; c_=6 if i%9==0 else 5 if i%7==0 else i%5; m_=M((x,y,z),(0,i,0)); W[far(x,z)].put(fir_(i,k) if pn else oak_(i,k*1.12,c_),m_,opt=1); W[far(x,z)].put(fir_(i,k,1) if pn else oak_(i,k*1.12,c_,1),m_,lo=1); SOLID.append(('c',x,z,.24*k+.05)); nt+=1
    n=0
    for i in range(900): # what grows and lies between the trees and along the ways
        a=R(i+31)*TAU; r=33+(R(i+9001)**.6)*(EDGE-42); x,z=r*math.cos(a),r*math.sin(a); wood=float(noise(x/52+5,z/52+2))>.12
        if n>300 or offroad(x,z)<2.5 or away_(x,z)<1 or (r<58 and z<-12) or any(math.hypot(x-p,z-q)<.6+e for p,q,e in taken) or any(math.hypot(x-p,z-q)<1.6+e for p,q,e in tk) or any((x-p)**2+(z-q)**2<1.4 for p,q,e in stand): continue
        kd=i%10
        if tilled(x,z,.3) or (kd==3 and (any(math.hypot(x-p,z-q)<3.2+e for p,q,e in tk) or any((x-p)**2+(z-q)**2<3.6 for p,q,e in stand))): continue
        y=ly(x,z); m=M((x,y-(.24 if kd<2 else .03),z),(0,i,0),.85+.5*R(i)); n+=1 # a bush sits in the grass, not on it (tools/settle.mjs)
        if kd<2: W[far(x,z)].put(bush_(i,1.0),m); SOLID.append(('c',x,z,.42)); taken.append((x,z,.6))
        elif kd==2 and wood: W[far(x,z)].put(shroom(i),m)
        elif kd==3 and i%3==0 and wood and offroad(x,z)>3.6: W[far(x,z)].put(log_(i),m); SOLID.append(('c',x,z,.8)); taken.append((x,z,1.2))
        elif kd==4: W[far(x,z)].put(stone_(['#b0a8a4','#a09894','#c0b8b2'][i%3]),M((x,y+.05,z),(0,i,0),(1.2,.72,1))); SOLID.append(('c',x,z,.42)); taken.append((x,z,.6))
        else:
            for j in range(3):
                x_,z_=x+.5*math.cos(j*2.1+i),z+.5*math.sin(j*2.1+i); m=M((x_,ly(x_,z_)-.02,z_),(0,i+j,0),.9+.6*R(i+j))
                if inside(x_,z_): continue
                for q in TF[:5 if j==0 else 3]: W[far(x,z)].add(q,['#7fb45a','#93c266','#6fa652'][(i+j)%3],m,opt=j>0,low=(0,.3,.8),sway=(0,.35,.05))
                if (i+j)%2: bloom(lambda g,c,o:W[far(x,z)].add(g,c,m,var=0,**(dict(o,opt=1) if j else o)),.32+.10*R(i+j),['#ff7f9f','#ffd35c','#ffffff','#b58af0','#ff9a5a'][(i+j)%5],i+j)
    for a in GREEN: tuft_(*a)
    print('trees',nt); meta['walk']=walkmap(meta); meta['rim']=rimline(); return meta
OUT=104. # so far one can walk: there the fence stands (village-rim.js)
def base(x,z): # the ground, or the paving on it
    h=np.array(ground(x,z),float)
    for a,b,q,top in DISCS: m=np.hypot(x-a,z-b)<q+.2; h[m]=np.maximum(h[m],top)
    return h
def stands(X0,Z0,C,nx,nz): # what one would run into, read off the things themselves: anything between knee and head
    hit=np.zeros((nz,nx),bool)
    for name,pc in W.parts.items():
        if name.startswith(('ground','water')): continue
        for v,f,c,o in pc:
            if o.get('sway') is not None or o.get('lo') or o.get('way') or (name.startswith('bare') and len(f)>3000): continue # leaves of grass, the plain versions, the land itself
            t=np.asarray(v)[f]; e=np.clip(np.ceil(np.max(np.linalg.norm(t[:,[0,1,2]]-t[:,[1,2,0]],axis=2),1)/.22).astype(int),1,60)
            for k in np.unique(e):
                q=t[e==k]; uv=np.array([(i/k,j/k) for i in range(k+1) for j in range(k+1-i)]); p=(q[:,None,0]+(q[:,1]-q[:,0])[:,None]*uv[None,:,0:1]+(q[:,2]-q[:,0])[:,None]*uv[None,:,1:2]).reshape(-1,3)
                i=np.floor((p[:,2]-Z0)/C).astype(int); j=np.floor((p[:,0]-X0)/C).astype(int); m=(i>=0)&(i<nz)&(j>=0)&(j<nx); i,j,p=i[m],j[m],p[m]; h=p[:,1]-base(p[:,0],p[:,2]); m=(h>.55)&(h<1.5); hit[i[m],j[m]]=True
    return hit
def drawn(X,Z,C): # how high the land lies as it is drawn: its faces are wider than the ground's own hills
    H=np.full(X.shape,-99.); x0,z0=X[0,0],Z[0,0]
    for name,pc in W.parts.items():
        if not name.startswith('bare'): continue
        for v,f,c,o in pc:
            if not o.get('way') and (len(f)<60 or max(np.ptp(v[:,0]),np.ptp(v[:,2]))<14): continue # the land and the roads on it, the garden paths, no towers
            for a,b,c_ in np.asarray(v)[f]:
                D=(b[0]-a[0])*(c_[2]-a[2])-(c_[0]-a[0])*(b[2]-a[2])
                if D>-1e-9: continue
                j0,j1=max(0,math.ceil((min(a[0],b[0],c_[0])-x0)/C)),min(X.shape[1]-1,math.floor((max(a[0],b[0],c_[0])-x0)/C)); i0,i1=max(0,math.ceil((min(a[2],b[2],c_[2])-z0)/C)),min(X.shape[0]-1,math.floor((max(a[2],b[2],c_[2])-z0)/C))
                if j1<j0 or i1<i0: continue
                x,z=X[i0:i1+1,j0:j1+1],Z[i0:i1+1,j0:j1+1]; u=((x-a[0])*(c_[2]-a[2])-(c_[0]-a[0])*(z-a[2]))/D; w=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/D; m=(u>-1e-4)&(w>-1e-4)&(u+w<1.0001); y=a[1]+(b[1]-a[1])*u+(c_[1]-a[1])*w; h=H[i0:i1+1,j0:j1+1]; h[m]=np.maximum(h,y)[m]
    return H
def walkmap(meta): # one byte of height and one bit of leave for each step of half a metre
    C=.5; X0,X1,Z0,Z1=-OUT-2,OUT+2,-OUT-2,OUT+2; nx,nz=int((X1-X0)/C),int((Z1-Z0)/C); xs=X0+(np.arange(nx)+.5)*C; zs=Z0+(np.arange(nz)+.5)*C; X,Z=np.meshgrid(xs,zs); r=np.hypot(X,Z); H=ground(X,Z); H[(r<PLAZA+.5)&~((np.abs(X)<STAIR[0])&(Z<STAIR[1]))]=0; bx,bz,by=meta['bridge']; on=(np.abs(X-bx)<1.55)&(np.abs(Z-bz)<14.6); H[on]=(by+1.04*(1-((Z-bz)/14.3)**2))[on]; jx,jz,jy,jl=meta['jetty']; oj=(np.abs(X-jx)<.75)&(Z<jz+1.2)&(Z>jz-jl+.4); H[oj]=jy+.04; hu,hv=hbuv(X,Z); hd=(np.abs(hu)<13.5)&(hv>.05)&(hv<2.6); H[hd]=QUAY; oj|=hd; hf=(np.abs(hu-16.2)<1.6)&(np.abs(hv-4.7)<2.2); H[hf]=QUAY+.09; oj|=hf # the boathouse's boards, one goes in
    px,pz=meta['pavilion']; op=np.hypot(X-px,Z-pz)<2.75; H[op]=gy(px,pz)+.36; rd=np.min([np.hypot(X-p[0],Z-p[1]) for q in RC for i in range(len(q)-1) for p in (q[i]+(q[i+1]-q[i])*t for t in (0,.34,.67))],0); rv=Z-river(X)
    for ux,uz in DOORS_: H[(X*ux+Z*uz>PLAZA-.2)&(X*ux+Z*uz<22.6)&(np.abs(-X*uz+Z*ux)<1.6)]=.05 # the tiles that lead to a house, also where the hill falls away under them
    sd,sk=stream.near(X,Z); sc=stream.edge(X,Z,sk); dry=sd>np.where(stream.S[sk]<stream.ONSQ,stream.HW[sk]+.36+.34,np.where(sc>stream.CUT[sk]+.12,sc+.15,stream.HW[sk]+.62)); over=np.zeros_like(dry)
    for x,z,q,half,wide,high,y0,y1 in stream.BRIDGES:
        a,b=math.sin(q),math.cos(q); u=((X-x)*a+(Z-z)*b)/(2*half)+.5; v=(X-x)*b-(Z-z)*a; m=(u>-.06)&(u<1.06)&(np.abs(v)<wide-.12); uu=np.clip(u,0,1); H[m]=(y0+(y1-y0)*uu+high*(1-(2*uu-1)**2))[m]; over|=m; dry&=~((u>-.04)&(u<1.04)&(np.abs(v)<wide+.55)&~m) # its walls
    ok=(r<PLAZA-.35)|((np.abs(X)<STAIR[0]-.25)&(Z<=STAIR[1]+1)&(Z>STAIR[2]-2))|((Z<-19)&(r>20.6)&(r<54)&(rv>10.4)&(np.abs(X)<46)&(open_(X,Z,r)>.9))|((rd<1.75)&(r<50)&(rv>8))|on|oj|((rv<-10.4)&(rd<9)&(Z>-88)&(np.abs(X-bx)<16))
    ok&=(H>WATER-.42)|on|oj; g=.34 # into the big river as far as the knees: rings run from whoever wades (square-walk.js)
    for s in SOLID:
        if s[0]=='c': ok&=np.hypot(X-s[1],Z-s[2])>s[3]+g
        elif s[0]=='r': _,x,z,ry,w,d=s; c,q=math.cos(ry),math.sin(ry); u=(X-x)*c-(Z-z)*q; v=(X-x)*q+(Z-z)*c; ok&=(np.abs(u)>w+g)|(np.abs(v)>d+g)
    # everywhere else one can go too (the owner, Dec 28: "best to not limit where we can go as much possible to not ruin immersion"): only what one sees stops anybody
    hit=stands(X0,Z0,C,nx,nz); by=hit.copy(); by[1:]|=hit[:-1]; by[:-1]|=hit[1:]; by[:,1:]|=hit[:,:-1]; by[:,:-1]|=hit[:,1:]; L=drawn(X,Z,C); land=~ok&~by&(r<OUT)&(r>PLAZA+.5)&(H>WATER-.42); soft=(r>27)&~on&~oj&~op&~over&(L>-90)&(np.abs(L-H)<2.2); H=np.where(soft,L,H); pv=np.zeros_like(on)
    for a,b,q,top in DISCS: m=(np.hypot(X-a,Z-b)<q)&(H<top+.25)&~over&dry; H[m]=np.maximum(H[m],top); pv|=m
    ok|=land&(H>WATER-.42); hv=np.zeros_like(ok)
    ok&=r>2.72+g; ok&=dry|over; ok|=over&(sd<4)
    for ux,uz in DOORS_: t=X*ux+Z*uz; s=-X*uz+Z*ux; ok|=(t>PLAZA-.8)&(t<21.7)&(np.abs(s)<1.25)
    for kind,x,y,z,ry,mir in HOMES: # their stairs and verandahs
        c,s_=math.cos(ry),math.sin(ry); u=((X-x)*c-(Z-z)*s_)*(-1 if mir else 1); v=(X-x)*s_+(Z-z)*c
        for x0,x1,z0,z1,y0,y1 in PLAN[kind]['floors']: m=(u>x0)&(u<x1)&(v>z0)&(v<z1); t=(v-z0)/max(z1-z0,1e-6); H=np.where(m,y+y0+(y1-y0)*t,H); ok|=m; hv|=m
        for x0,x1,z0,z1,y0,y1 in PLAN[kind]['floors']: # and the ground before their foot is free, however thick the newel posts look to a map of half metres
            if y1<.1: ok|=(u>x0)&(u<x1)&(v>=z1)&(v<z1+1.)&(np.abs(H-y-y1)<.6)
    # only what hangs together with the square, and no step higher than one can go
    seen=np.zeros_like(ok); st=[(int((8-Z0)/C),int((0-X0)/C))]; seen[st[0]]=ok[st[0]]
    while st:
        i,j=st.pop()
        for a,b in ((1,0),(-1,0),(0,1),(0,-1)):
            p,q=i+a,j+b
            if 0<=p<nz and 0<=q<nx and ok[p,q] and not seen[p,q] and abs(H[p,q]-H[i,j])<.62: seen[p,q]=True; st.append((p,q))
    ok=seen; lo,hi=float(H[ok].min()),float(H[ok].max()); q=np.round((H-lo)/(hi-lo)*254).clip(0,254).astype(np.uint8); q[~ok]=255; print('walk',int(ok.sum())*C*C,'square metres; heights',round(lo,2),round(hi,2)); q2=np.diff(q.astype(np.int16),axis=1,prepend=0).astype(np.uint8)
    # what one stands on: 0 road, 1 stone, 2 grass, 3 sand, 4 wood, 5 snow, 6 water; written as runs (kind, how many)
    kd=np.full(X.shape,2,np.uint8); kd[rd<1.95]=0; kd[(r<PLAZA+.5)|((np.abs(X)<STAIR[0]+.3)&(Z<STAIR[1]+1)&(Z>STAIR[2]-.4))]=1; kd[on]=1; kd[oj|op|hv]=4; kd[pv]=1
    for ux,uz in DOORS_: kd[(X*ux+Z*uz>PLAZA-.8)&(X*ux+Z*uz<22.4)&(np.abs(-X*uz+Z*ux)<1.5)]=1
    kd[(((X-86.5)/11)**4+((Z+48.5)/8.2)**4<1)&(kd==2)]=3 # the sand before the beach boxes
    kd[(X>84)&(np.abs(rv)<15.5)&(kd==2)]=3 # the beach at the river's mouth
    kd[(sd<sc+.25)&~over]=3; kd[(sd<sc+.25)&~over&(stream.S[sk]<stream.ONSQ)]=1; kd[over]=1; kd[(H<WATER+.2)&~oj&~on&~ok]=6; kd[(H<WATER+.2)&~oj&~on&ok&~over]=3; f=kd.ravel(); cut=np.concatenate([[0],np.nonzero(np.diff(f))[0]+1,[len(f)]]); run=[]
    for a,b in zip(cut[:-1],cut[1:]):
        while b>a: m_=min(255,b-a); run+=[int(f[a]),int(m_)]; a+=m_
    return dict(x=X0,z=Z0,c=C,nx=nx,nz=nz,lo=round(lo,4),hi=round(hi,4),d=base64.b64encode(q2.tobytes()).decode(),k=base64.b64encode(bytes(run)).decode())
def rimline(): # the fence round the village: where each post stands, on the ground as it is drawn, and what follows it: 1 rails to the next one, 2 a gate, 0 nothing (the river). village-rim.js builds it
    RR=OUT+1; WATER_=WATER+.40; lines=[W.parts[n] for n in W.parts if n.startswith('bare')]; X=[]
    def tops(P): # the highest face over each point
        P=np.array(P); h=np.full(len(P),-99.)
        for pc in lines:
            for v,f,c,o in pc:
                v=np.asarray(v)
                t=v[f]; rr=np.hypot(t[:,:,0],t[:,:,2]); t=t[(rr.max(1)>RR-9)&(rr.min(1)<RR+9)]
                for a,b,c_ in t:
                    D=(b[0]-a[0])*(c_[2]-a[2])-(c_[0]-a[0])*(b[2]-a[2])
                    if abs(D)<1e-9: continue
                    u=((P[:,0]-a[0])*(c_[2]-a[2])-(c_[0]-a[0])*(P[:,1]-a[2]))/D; w=((b[0]-a[0])*(P[:,1]-a[2])-(P[:,0]-a[0])*(b[2]-a[2]))/D; m=(u>-1e-4)&(w>-1e-4)&(u+w<1.0001); h[m]=np.maximum(h[m],(a[1]+(b[1]-a[1])*u+(c_[1]-a[1])*w)[m])
        return h
    at=lambda a:(RR*math.cos(a),RR*math.sin(a)); fine=np.arange(4096)/4096*TAU; H=tops([at(a) for a in fine]); hy=lambda a:float(np.interp(a%TAU,np.append(fine,TAU),np.append(H,H[0]))); gates=[]
    for P in RC:
        r=np.hypot(P[:,0],P[:,1]); k=np.nonzero((r[:-1]<RR)&(r[1:]>=RR))[0]
        if len(k): i=k[0]; t=(RR-r[i])/(r[i+1]-r[i]); q=P[i]+(P[i+1]-P[i])*t; gates.append(math.atan2(q[1],q[0])%TAU)
    gates.sort(); half=2.15/RR; ends=[]
    for i,g in enumerate(gates): ends.append((g-half,g+half,2)); n=gates[(i+1)%len(gates)]+(TAU if i==len(gates)-1 else 0); ends.append((g+half,n-half,1))
    out=[]
    for a,b,k in ends:
        if k==2: out.append((a,2)); continue
        L=[a+(b-a)*i/n for n in (max(1,round((b-a)*RR/3.2)),) for i in range(n+1)]; i=0
        while i<len(L)-1: # where the land bends between two posts one more stands
            p,q=L[i],L[i+1]; off=max(abs(hy(p+(q-p)*t)-(hy(p)+(hy(q)-hy(p))*t)) for t in (.25,.5,.75))
            if off>.13 and (q-p)*RR>1.1: L.insert(i+1,(p+q)/2)
            else: i+=1
        for p,q in zip(L[:-1],L[1:]): wet=min(hy(p+(q-p)*t) for t in (0,.25,.5,.75,1))<WATER_; out.append((p,0 if wet else 1))
    o=[]
    for i,(a,k) in enumerate(out): # a post alone in the water is none
        if k==0 and out[i-1][1]==0: continue
        x,z=at(a); o.append([round(x,2),round(z,2),round(hy(a),2),k])
    print('fence:',len(o),'posts,',sum(q[3]==2 for q in o),'gates'); return o
DAYSKY=np.array([.31,.33,.35]) # and by day: a path or a stone under trees was nearly black on weak devices, whose ground carries its shade in itself (30 Dec 2026). Only the dark is lifted, what lies in the sun stays as it was
NIGHTSKY=np.array([.10,.13,.24]) # what comes from everywhere at night: under the trees it was black (the owner's picture, 29 Dec)
FILES=[('square',('ground','near','bare','water')),('square-park',('park',)),('square-far',('far',))]
if __name__=='__main__' and sys.argv[1]=='head': # head DIR: the table of the place anew (walk, doors, lamps ...) in a file that is baked already
    import struct,gzip; meta=layout(); p=sys.argv[2]+'/square.w3d'; b=open(p,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); h.update(meta); q=json.dumps(h,separators=(',',':')).encode(); q+=b' '*(-len(q)%4); b=b[:4]+struct.pack('<I',len(q))+q+b[8+n:]; open(p,'wb').write(b); open(p+'.gz','wb').write(gzip.compress(b,9,mtime=0)); print('head',n,'to',len(q))
elif __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 32; t=time.time(); meta=layout(); W.build(); [print(n,sum(d['seg'][0]+d['seg'][1] for k,d in W.data.items() if k.startswith(p)),'strong,',sum(d['seg'][1]+d['seg'][2] for k,d in W.data.items() if k.startswith(p)),'light') for n,p in FILES]
    GHOST={'ghost'}; ALL=[n for n in W.data if n not in GHOST]; res={}; W.hidden(); G=[n for n in ALL if n.startswith('ground')]
    # the light of the last bake is kept beside the output (lit.npz): with KEEP=1 only parts whose own shape changed are baked again, a minute or two instead of twenty. What stands beside them keeps its old light: for small mends, not when something large moved
    import os,hashlib; KEY={n:hashlib.md5(np.round(W.data[n]['V'],3).astype('f4').tobytes()+np.asarray(W.data[n]['F'],'i4').tobytes()).hexdigest() for n in ALL}; KF=out+'/lit.npz'; KEPT=dict(np.load(KF)) if os.environ.get('KEEP') and os.path.exists(KF) else {}; LIT={'key/'+n:np.array(KEY[n]) for n in ALL}
    for night in (1,0):
        W.scene(night)
        if night:
            W.sky('#6a5a9a','#24307a',.80); W.light('SUN',(5,9,-9),'#a9bcff',1.9,.06)
            for x,y,z,k in meta['glow']: W.light('POINT',(x,y+.55,z),'#ffb060',150*k,.25)
        else: W.sky('#fff0da','#9ccdf6',1.15); W.light('SUN',(-9,13,9),'#fff0d2',4.6,.03)
        lit={n:KEPT[f'{night}/{n}'] for n in ALL if f'{night}/{n}' in KEPT and KEY[n]==str(KEPT.get('key/'+n))}; todo=[n for n in ALL if n not in lit]; print(len(lit),'parts keep their light, to do:',len(todo),flush=True); lit.update(W.bake(todo,smp) if todo else {}); LIT.update({f'{night}/{n}':lit[n] for n in ALL}); res[night]={n:film((lit[n]+NIGHTSKY if night else np.sqrt(lit[n]**2+DAYSKY**2))*W.data[n]['A']+(W.data[n]['E'][:,:3] if night else W.data[n]['E'][:,3:]),1.25 if night else 1.0) for n in ALL}
    data=W.data
    for n in G: data[n]['S']=np.zeros(len(data[n]['V']))
    for i,(name,p) in enumerate(FILES): W.data={k:d for k,d in data.items() if k.startswith(p)}; write(out+'/'+name,W,res[1],res[0],meta if i==0 else {})
    np.savez(KF,**LIT)
    print(round(time.time()-t),'s')
