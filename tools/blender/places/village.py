"""village.py OUTDIR [samples] : the village square and the valley it stands in. y=0 is the square's own ground."""
from world import *
W=World(); R=rnd
TIMBER='#4a2f20'; STONE=['#8b8794','#9a94a0','#7d7a8a','#a39c9c']; WALLS=['#f3e2c2','#ecd0a6','#e9e4d2','#f2d3bd','#dfe3d6','#e8c79c']; ROOFS=['#a5483a','#8d5a3c','#5d6a8e','#7a4d62','#94573a','#4f7470']; DOORS=['#3f7470','#9c3f38','#46618c','#7a5a2c','#5b7a45']
GLASS=lambda i=0:dict(glow=(['#ffb64d','#ffc56a','#ffa23c'][i%3],[1.5,1.9,1.2][i%3],'#8fb4d6',.10),var=0)
# ---------- the lie of the land ----------
def river(x): return -54+8*np.sin(np.asarray(x,float)/36+.4)+4*np.sin(np.asarray(x,float)/15)
def ground(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); r=np.hypot(x,z); h=-7.5*smooth(16,58,r)+.5*noise(x/9,z/9)*smooth(15,30,r)*(1-smooth(60,120,r))+4.5*noise(x/47+3,z/47)*smooth(40,110,r)
    north=smooth(-72,-190,z); south=smooth(35,170,z); h=h+north*30+south*20+smooth(60,190,np.abs(x))*16
    h=h+15*np.exp(-((x+47)**2+(z+44)**2)/300)               # the mill's hill
    h=h+17*np.exp(-((x-30)**2+(z+142)**2)/560)              # the castle's hill
    k=np.exp(-((z-river(x))/9.)**2)*smooth(30,42,r); h=h*(1-k)+(-10.2)*k
    return h
WATER=-9.3
ROADS=[[(3.1,-9.5),(3.9,-16),(5.2,-24),(8,-35),(10.5,-47),(11,-60),(6,-74),(9,-92),(22,-112),(38,-124),(34,-137)],[(9,-4),(14,-6.4),(23,-10.5),(36,-13),(54,-9),(82,-16),(120,-10)],[(-9,-3.6),(-14,-5.8),(-23,-9),(-34,-8),(-52,-14),(-80,-6),(-125,-16)],[(0,9.5),(.3,16),(-2,27),(-9,42),(-6,62),(8,90),(4,130)]]
def curve(P,n=6):
    P=[np.array(p,float) for p in P]; o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for s in range(n): t=s/n; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[P[-1]])
RC=[curve(r) for r in ROADS]; ROADPTS=np.concatenate(RC)
def offroad(x,z): return np.min(np.hypot(ROADPTS[:,0]-x,ROADPTS[:,1]-z))
# ---------- a house ----------
def roofrows(pc,w,d,rh,n,m,over=.42,flare=.16,sag=.10,role='roof',tiles=True,back=True):
    if tiles: q=Piece(); _roof(q,w,d,rh,n,m,over,flare,sag,role,True,back); [pc.append((a,b,c,{**o,'opt':1})) for a,b,c,o in q]; q=Piece(); _roof(q,w,d,rh,4,3,over,flare,sag,role,False,back); [pc.append((a,b,c,{**o,'lo':1})) for a,b,c,o in q]
    else: _roof(pc,w,d,rh,n,m,over,flare,sag,role,False,back)
def _roof(pc,w,d,rh,n,m,over,flare,sag,role,tiles,back):
    """a pitched roof, ridge along x, standing on y=0; rows of tiles, each with its own lip. Closed from every side: ends of the rows, boards under the open ends, an underside"""
    rows_=(n,m,tiles); L=w+over*2; D=d/2+over
    def top(u,v): return ((u-.5)*L, rh*(1-v)+flare*(v**3)*.9-sag*(1-(2*u-1)**2)*(1-v)+.02, D*v)
    for s in (1,-1) if back else (1,):
        n,m,tiles=rows_ if s>0 or back==2 else (4,m,False) if rows_[2] else rows_ # the side that looks away: plain rows
        for j in range(n):
            v0,v1=j/n,(j+1)/n+.012; a=np.array(top(.5,v0)); b=np.array(top(.5,v1)); q=b-a; q/=np.linalg.norm(q); nn=np.array([0,q[2],-q[1]]); th=.075
            k=m if tiles else 2
            for i in range(k):
                off=(j%2)*.5 if tiles else 0; u0=(i-off)/k; u1=(i+1-off)/k
                if i==k-1 and off: u1=1.
                u0,u1=max(0,u0),min(1,u1)
                g=.006 if tiles else 0; A=np.array(top(u0+g*(u0>0),v0)); B_=np.array(top(u1-g*(u1<1),v0)); jit=(R(i*7+j*13+n)-.5)*.03 if tiles else 0
                C_=np.array(top(u1-g*(u1<1),v1))+nn*th; D_=np.array(top(u0+g*(u0>0),v1))+nn*th; C_[2]+=jit; D_[2]+=jit
                if tiles: e=np.array(top((u0+u1)/2,v1+.03/n*2))+nn*th*1.15; e[2]+=jit; V=[A,B_,C_,e,D_, C_,e,D_, C_-nn*th*1.3,e-nn*th*1.3,D_-nn*th*1.3]; F=[(0,4,3),(0,3,1),(1,3,2),(5,6,8),(8,6,9),(6,7,9),(9,7,10)]; lo,hi=(10,4),(8,2)
                else: V=[A,B_,C_,D_,C_,D_,C_-nn*th*1.4,D_-nn*th*1.4]; F=[(0,3,2),(0,2,1),(4,5,6),(6,5,7)]; lo,hi=(7,3),(6,2)
                for on,(x,y),z,turn in ((u0==0 or tiles and j==n-1,lo,A,0),(u1==1 or tiles and j==n-1,hi,B_,1)): # its ends, where nothing stands beside it
                    if on: t=len(V); V+=[z,V[x],V[y]]; F.append((t,t+1,t+2) if not turn else (t,t+2,t+1))
                if j==n-1: F+=[(0,9,10),(0,1,9),(1,8,9)] if tiles else [(0,6,7),(0,1,6)] # the last row from below
                pc.add((V,F),role,M(scl=(1,1,s)) if s<0 else None,var=.13 if tiles else .07)
    n,m,tiles=rows_
    for s in (1,-1) if back else (1,): # seen from below: a sheet that turns up behind the last row
        g=grid(2,3,lambda u,v:(lambda p:(p[0],p[1]-(.08 if v<.9 else -.01),p[2]*s))(top(u,min(1,v*1.5)))); pc.add((g[0],g[1] if s>0 else g[1][:,::-1]),'trim',var=0)
    if tiles:
        for s in (1,-1): # boards under the tiles, so that no sky shows between them
            g=grid(2,3,lambda u,v:(lambda p:(p[0],p[1]-.005,p[2]*s))(top(u,v))); pc.add((g[0],g[1] if s<0 else g[1][:,::-1]),role,var=0,low=(-99,-98,1))
    # the ridge, and the boards under the open ends
    rp=[top(u,0) for u in np.linspace(0,1,6 if tiles else 3)]; pc.add(tube([(p[0]*1.012,p[1]+.02,0) for p in rp],.13 if w>3 else .075,7 if tiles else 4),role,var=.05,low=(rh-.4,rh,.8))
    for e in (-1,1):
        for s in (1,-1) if back else (1,):
            V=[];F=[]; x=e*(L/2+.004)
            for v in np.linspace(0,1,4): p=top((e+1)/2,v); V+=[(x,p[1]+.012,p[2]*s),(x,p[1]-.17,p[2]*s),(x-e*.07,p[1]-.17,p[2]*s),(x-e*.07,p[1]-.07,p[2]*s)]
            for i in range(3):
                for k in range(3): a=i*4+k; F+=[(a,a+1,a+5),(a,a+5,a+4)]
            F+=[(12,13,14),(12,14,15)]; pc.add((V,[f if s*e<0 else f[::-1] for f in F]),'trim')
def window(pc,x,y,z,w=.82,h=.98,i=0,box_=True,shut=True,m=None):
    g=Piece(); l=Piece(); l.add(quad(w,h,.075),'#26384e',**GLASS(i)); l.add(lath(w+.24,h+.26,.07),'trim',M((0,0,.03))); l.add(quad(.06,h,.085),'trim'); l.add(quad(w,.06,.085),'trim',M((0,h*.14,0)))
    if box_: l.add(lath(w+.3,.20,.26),'#6b4329',M((0,-h/2-.20,.20))); l.add(lath(w+.24,.14,.22),'#5b8c48',M((0,-h/2-.05,.20))); [l.add(quad(.15,.13,.33),['#ff6f91','#ffd35c','#ffffff','#ff8f4a'][(q+i)%4],M(((q-1.5)*w*.28,-h/2-.02,0))) for q in range(4)]
    if shut: [l.add(lath(.40,h+.06,.06),'door',M((k*(w/2+.32),0,.045))) for k in (1,-1)]
    g.add(lath(w,h,.03),'#26384e',M((0,0,.012)),**GLASS(i))
    for k in (1,-1): g.add(lath(.11,h+.2,.13),'trim',M((k*(w/2+.02),0,.04))); 
    g.add(bar(w+.34,.13,.17,.03),'trim',M((0,h/2+.07,.05))); g.add(bar(w+.4,.11,.27,.03),'trim',M((0,-h/2-.05,.10)))
    g.add(lath(.055,h,.07),'trim',M((0,0,.04))); g.add(lath(w,.055,.07),'trim',M((0,h*.14,.04)))
    if shut:
        for k in (1,-1):
            g.add(bar(.40,h+.06,.06,.018),'door',M((k*(w/2+.30),0,.045),(0,-k*.16,0))); 
            for q in (.28,-.28): g.add(lath(.30,.05,.03),'trim',M((k*(w/2+.30),q*h,.085),(0,-k*.16,0)),opt=1)
    if box_:
        g.add(bar(w+.30,.20,.37,.035),'#6b4329',M((0,-h/2-.20,.145)))
        g.add(grid(6,2,lambda u,v:((u-.5)*(w+.26),-h/2-.12+(.13+.04*math.sin(u*19+i))*math.sin(v*PI)*min(1,8*u+.05,8.05-8*u),.35-v*.26)),'#4a7a40',var=.1)
        for q in range(6): g.add(ball(.082,5,3),['#ff6f91','#ffd35c','#ffffff','#ff8f4a','#c98af0'][(q+i)%5],M(((q-2.5)*w*.2,-h/2+.05+.05*(q%2),.23+.03*(q%2)),(q,q,0)),opt=q%2)
    q=(M((x,y,z)) if m is None else m @ M((x,y,z))); pc.put(g,q,opt=1); pc.put(l,q,lo=1); return pc
def door(pc,x,z,i=0,m=None,wd=1.02,h=1.95):
    g=Piece(); l=Piece(); l.add(lath(wd+.26,h+.12,.12),'stone',M((0,h/2,.0))); l.add(quad(wd,h,.10),'door',M((0,h/2,0))); l.add(quad(.34,.34,.12),'#26384e',M((0,h*.72,0)),**GLASS(i)); l.add(lath(wd+.7,.16,.62),'stone',M((0,.06,.36))); l.add(lath(.05,.05,.42),'#26242e',M((wd*.78,2.02,.13))); l.add(cyl(.10,.12,.24,5),'#ffd98a',M((wd*.78,1.78,.28)),glow=('#ffb95a',7,'#fff2d0',.35),var=0); n=9; arch=[(-wd/2,0),(wd/2,0)]+[(math.cos(a)*wd/2,h-wd/2+math.sin(a)*wd/2) for a in np.linspace(0,PI,n)]
    g.add(slab([(p[0]*1.26,p[1]*1.07) for p in arch],.18,.04),'stone',M((0,0,0))); g.add(slab(arch,.14,.03),'door',M((0,.02,.09)))
    for k in (-.25,0,.25): g.add(lath(.03,h*.8,.02),'#2a1a12',M((k*wd,h*.44,.165)),opt=1)
    for y in (.45,1.35): g.add(lath(wd*.72,.07,.03),'#2b2a30',M((-.08*wd,y,.17)))
    g.add(ball(.055,8,5),'#d9a441',M((wd*.32,h*.45,.20))); g.add(box(wd+.7,.16,.62,.05),'stone',M((0,.06,.36))); g.add(lath(.34,.34,.02),'#26384e',M((0,h*.72,.165)),**GLASS(i))
    # a lamp beside it
    g.add(tube([(wd*.78,1.93,-.05),(wd*.78,2.05,.28)],.025,5),'#26242e'); g.add(lathe([(0,-.16),(.05,-.16),(.10,-.12),(.12,.08),(0,.10)],6),'#ffd98a',M((wd*.78,1.92,.28)),glow=('#ffb95a',7,'#fff2d0',.35),var=0); g.add(lathe([(.17,0),(0,.13)],6),'#26242e',M((wd*.78,1.99,.28)))
    q=M((x,0,z)) if m is None else m @ M((x,0,z)); pc.put(g,q,opt=1); pc.put(l,q,lo=1); return pc
def wall(pc,w,h,z,y=0,x=0,ry=0,n=5,m_=5,gable=0,role='wall'):
    """one side of a house, cut fine enough to catch the light of lamps. gable: how high its point goes above h"""
    def f(u,v): return ((u-.5)*w,y+v*(h+gable*(1-abs(2*u-1))),0)
    g=grid(n if not gable else n//2*2,m_,f); q=M((x,0,0),(0,ry,0)) @ M((0,0,z)); pc.add(g,role,q,low=(0,1.3,.80),var=.02)
def eave(rh,d,over,flare): v=(d/2)/(d/2+over); return rh*(1-v)+flare*v**3*.9-.07 # how high the roof is over the wall
def house(seed,w=4.2,h=3.5,d=3.8,kind='eaves'):
    """kind eaves: the roof's long side to the square; gable: its point to the square; shop: with a sign and an awning"""
    pc=Piece(); r=lambda n:R(seed*13.7+n); h1=1.95; j=.16; gab=kind!='eaves'; rh=(1.9+r(1)*.5)*(1.12 if gab else 1); 
    W0,D0=w,d # below; the upper floor stands out a little on every side
    # a stone foot, corners of stone
    pc.add(box(w+.16,.5,d+.16,.05),'stone',M((0,.2,0)),var=.04)
    for sx in (1,-1):
        for k in range(5): pc.add(bar(.40 if k%2 else .27,.27,.27 if k%2 else .40,.035),'stone',M((sx*(w/2-.10),.55+k*.29,d/2-.10)),var=.12,opt=1)
    for s,(ww,zz) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))): wall(pc,ww,h1,zz,0,0,s*HP,6 if s==0 else 3,4 if s==0 else 2)
    # the upper floor
    wu,du=w+j*2,d+j*2; hu=h-h1
    for s,(ww,zz) in enumerate(((wu,du/2),(du,wu/2),(wu,du/2),(du,wu/2))): ev=eave(rh,du if not gab else wu,.42,.16); wall(pc,ww,hu+ev,zz,h1,0,s*HP,6 if s==0 else 4,3,gable=rh*.95-ev if (s%2==0)==gab else 0)
    pc.add((np.array([(-wu/2,h1,du/2),(wu/2,h1,du/2),(wu/2,h1,-du/2),(-wu/2,h1,-du/2)]),[(0,2,1),(0,3,2)]),'trim')
    bm=lambda a,b,c,p,ry=0,rz=0,**o: pc.add(lath(a,b,c) if ry else bar(a,b,c,.028),'trim',M((0,0,0),(0,ry,0)) @ M(p,(0,0,rz)),**o)
    for s,(ww,zz) in enumerate(((wu,du/2),(du,wu/2),(wu,du/2),(du,wu/2))):
        o={} if s==0 else dict(opt=1) if s==2 else {}
        bm(ww+.14,.20,.16,(0,h1+.05,zz),s*HP,**o); bm(ww+.10,.15,.13,(0,h-.08,zz),s*HP,**o)
        for k in ((-1,-.36,.36,1) if s==0 else (-1,0,1)): bm(.16,hu,.13,(k*(ww/2-.05),h1+hu/2,zz),s*HP,**(o if abs(k)<1 else {}))
        for k in (1,-1): L=math.hypot(ww*.27,hu*.8); bm(.12,L,.10,(k*ww*(.345 if s==0 else .25),h1+hu*.5,zz-.005),s*HP,-k*math.atan2(ww*.27,hu*.8),opt=1) if s!=0 else None
    if gab:
        for k in (-1,0,1): hh=rh*.93*(1-abs(k)*.46); bm(.14,hh,.12,(k*wu*.23,h+hh/2-.05,du/2))
        bm(wu*.56,.13,.12,(0,h+rh*.42,du/2)); 
    for k in np.linspace(-.42,.42,5): pc.add(lath(.13,.17,.34),'trim',M((k*w,h1-.08,d/2+.10)),opt=1) # the joists it stands on
    # roof
    rf=Piece(); long,deep=(wu,du) if not gab else (du,wu); roofrows(rf,long,deep,rh,6,7 if long>4 else 6,back=2 if gab else 1); pc.put(rf,M((0,h-.06,0),(0,HP if gab else 0,0)))
    # chimney
    cx,cz=(w*.28,-d*.16) if not gab else (w*.24,-d*.22); cy=h+rh*.45; pc.add(box(.56,1.9,.56,.04),'brick',M((cx,cy+.5,cz)),var=.03)
    for k in range(3): pc.add(box(.62,.07,.62,.02),'brick',M((cx,cy+.55+k*.32,cz)),var=.15,opt=1)
    pc.add(box(.74,.14,.74,.04),'stone',M((cx,cy+1.45,cz))); 
    for k in (1,-1): pc.add(cyl(.11,.09,.30,7),'#9a5a40',M((cx+k*.15,cy+1.5,cz)))
    # what looks at the square
    s1=1 if r(2)>.5 else -1; door(pc,-s1*w*.22,d/2,seed)
    if kind=='shop':
        g=Piece(); ww=1.55; g.add(lath(ww,1.05,.03),'#26384e',M((0,1.15,.02)),**GLASS(seed)); 
        for k in (-1,-.33,.33,1): g.add(lath(.08,1.1,.10),'trim',M((k*ww/2,1.15,.05)))
        g.add(bar(ww+.3,.14,.36,.03),'trim',M((0,.55,.14))); g.add(bar(ww+.2,.12,.14,.03),'trim',M((0,1.72,.06)))
        for k in range(6): c='tint' if k%2 else '#fff3df'; x0=(k/6-.5)*(ww+.34); x1=((k+1)/6-.5)*(ww+.34); xm=(x0+x1)/2; g.add(([(x0,1.92,.08),(x1,1.92,.08),(x1,1.62,.80),(x0,1.62,.80),(x1,1.62,.80),(x0,1.62,.80),(x1-.02,1.47,.81),(xm,1.42,.81),(x0+.02,1.47,.81)],[(0,3,2),(0,2,1),(4,5,7),(4,7,6),(5,8,7),(0,2,3),(0,1,2),(4,7,5),(4,6,7),(5,7,8)]),c,var=0)
        for k in range(5): g.add(ball(.13,7,5),['#d9a05a','#c9803c','#e0b070'][k%3],M((-.56+k*.28,.70,.18),(0,k,0),(1.3,.75,.9)))
        pc.put(g,M((s1*w*.20,0,d/2)))
        # a sign on an iron arm: a loaf, a boot, a key
        sx=-s1*w*.46; pc.add(tube([(sx,2.75,du/2),(sx,2.80,du/2+.95)],.028,5),'#26242e'); pc.add(tube([(sx,2.45,du/2),(sx,2.76,du/2+.5)],.02,5),'#26242e'); pc.add(box(.07,.62,.72,.03),'door',M((sx,2.36,du/2+.56))); pc.add(box(.09,.46,.55,.02),'#f1ddb0',M((sx,2.36,du/2+.56)))
        for k in (1,-1): pc.add(ball(.13,8,5),['#a8652c','#46618c','#9c3f38'][seed%3],M((sx+k*.045,2.36,du/2+.56),(0,0,0),(.25,.8,1.6)))
    else: window(pc,s1*w*.20,1.12,d/2,.86,.92,seed,shut=False)
    if gab: 
        for k in (1,-1): window(pc,k*w*.225,h1+hu*.52,du/2+.03,.74,.86,seed+k+2,shut=False)
        window(pc,0,h+rh*.24,du/2+.02,.5,.52,seed+1,box_=False,shut=False)
    else:
        for k in (1,-1): window(pc,k*w*.23,h1+hu*.50,du/2+.03,.74,.84,seed+k+3,shut=False)
        if r(5)>.35: # a dormer in the roof
            dm=Piece(); dm.add(box(1.0,.95,1.3,.03),'wall',M((0,.45,-.5))); window(dm,0,.5,.16,.56,.6,seed+5,box_=False,shut=False); q=Piece(); roofrows(q,1.35,.95,.5,2,3,.14,.04,0,back=2); dm.put(q,M((0,.90,-.42),(0,HP,0))); pc.put(dm,M((s1*w*.04,h+rh*.22,du/2-.42)))
    for k in (1,-1): window(pc,0,h1+hu*.5,wu/2+.03,.7,.8,seed+6+k,box_=False,shut=False,m=M((0,0,0),(0,k*HP,0)))
    for x,y in ((-.24,h1+hu*.5),(.24,h1+hu*.5),(-.24,1.05)): q=M((0,0,0),(0,PI,0)) @ M((x*w,y,(du if y>h1 else d)/2)); pc.add(quad(.70,.80,.075),'#26384e',q,**GLASS(seed+1)); pc.add(lath(.94,1.06,.07),'trim',q @ M((0,0,.03))); pc.add(quad(.06,.8,.085),'trim',q,opt=1)
    # something at the foot of the wall
    if r(7)>.4:
        x=s1*w*.47; pc.add(lathe([(.24,0),(.31,.35),(.24,.72),(.20,.72),(0,.66)],9,(2,)),'#7a4d2c',M((x,0,d/2+.42)))
        for y in (.16,.56): pc.add(ring(.285,.025,10,4),'#2b2a30',M((x,y,d/2+.42)))
    # ivy climbing a corner
    if r(8)>.45:
        for k in range(16): a=k/16; pc.add(ball(.24*(1.15-a*.6),5,3),['#3d6b3a','#4d7f42','#5b8c48'][k%3],M((-s1*(w/2-.05-.25*a*R(k)),.3+a*2.7,d/2+.10+(.16 if .3+a*2.7>h1 else 0)+.05*R(k+3)),(0,k,0),(1,1.05,.55)),opt=k%2)
    return pc
def paints(i): return dict(wall=WALLS[i%6],roof=ROOFS[(i*5+2)%6],trim=['#4a2f20','#5b3a26','#3f2a22'][i%3],door=DOORS[(i*3+1)%5],stone=STONE[i%4],brick=['#9a5a46','#8a5648','#a4644a'][i%3],tint=['#d8503c','#46618c','#4d8a5a'][i%3])
FOOT=0. # how deep its foot goes: on a slope (square.py)
def cottage(seed,w=4,h=2.9,d=3.6): # for the streets further out: the same house, simply
    pc=Piece(); r=lambda n:R(seed*9.1+n); rh=1.8+r(1)*.6; gab=r(2)>.5
    for s,(ww,zz) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))): ev=eave(rh,d if not gab else w,.42,.16); wall(pc,ww,h+ev,zz,0,0,s*HP,2,2,gable=rh*.95-ev if (s%2==0)==gab else 0)
    pc.add(plain(w+.12,.45+FOOT,d+.12),'stone',M((0,.1-FOOT/2,0)))
    for s,(ww,zz) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))):
        for k in (-1,0,1): pc.add(lath(.15,h,.09),'trim',M((0,0,0),(0,s*HP,0)) @ M((k*(ww/2-.04),h/2,zz)),opt=k==0)
        pc.add(lath(ww+.1,.15,.10),'trim',M((0,h*.52,zz) if s==0 else (0,h*.52,0),(0,s*HP,0)) if s==0 else M((0,0,0),(0,s*HP,0)) @ M((0,h*.52,zz)))
        for k in (1,-1):
            for y in (.27,.76):
                if y<.5 and k<0 and s==0: pc.add(lath(.9,1.6,.08),'door',M((-w*.24,.8,d/2))); continue
                if s and r(s*5+k+y)<.35: continue
                q=M((0,0,0),(0,s*HP,0)) @ M((k*ww*.24,h*y,zz)); pc.add(quad(.72,.74,.055),'#26384e',q,**GLASS(seed+k)); pc.add(lath(.9,.92,.05),'trim',q @ M((0,0,.02))); pc.add(lath(.06,.74,.09),'trim',q,opt=1)
    rf=Piece(); L,D=(w,d) if not gab else (d,w); roofrows(rf,L,D,rh,4,3,tiles=False); pc.put(rf,M((0,h-.05,0),(0,HP if gab else 0,0))); pc.add(plain(.5,1.5,.5),'brick',M((w*.25,h+rh*.7,-d*.18))); pc.add(plain(.64,.14,.64),'stone',M((w*.25,h+rh*.7+.75,-d*.18))); return pc
def hut(seed): # a house on the horizon
    pc=Piece(); w,d,h=3.6+R(seed),3.2,2.4; pc.add(plain(w,h,d),'wall',M((0,h/2-.3,0))); s=[(-d/2-.3,0),(d/2+.3,0),(0,1.9)]; V=[(x,h-.35+y,z) for x in (-w/2-.3,w/2+.3) for z,y in s]; pc.add(([V[0],V[3],V[5],V[2]],[(0,2,1),(0,3,2)]),'roof'); pc.add(([V[1],V[4],V[5],V[2]],[(0,1,2),(0,2,3)]),'roof'); pc.add(([V[0],V[1],V[2],V[3],V[4],V[5]],[(0,1,2),(3,5,4)]),'wall')
    for s_ in range(4): pc.add(quad(.8,.8,.03),'#26384e',M((0,0,0),(0,s_*HP,0)) @ M(((-1)**s_*.7,1.0,(d if s_%2==0 else w)/2)),**GLASS(seed+s_))
    return pc
# ---------- trees, and what stands in the square ----------
def crown(seed,tris,wide=1.): # leaves: soft balls melted together, a rough skin
    L=[((0,.1,0),(.95*wide,.8,.95*wide))]+[((math.cos(k*2.4+seed)*.68*wide,-.05+.55*R(seed*3+k),math.sin(k*2.4+seed)*.68*wide),.46+.2*R(seed+k*5)) for k in range(8)]+[((.1,.72,0),.52)]
    return blob(L,.10,tris,1,.20 if tris>400 else .10,seed)
LEAF=['#3f7d45','#4b8a48','#35703f','#5a9450','#6f9a48','#c98a3c']
def leafcol(c,top=1.25): # brighter where the crown looks up
    c=hexc(c)
    def f(V): k=smooth(V[:,1].min(),V[:,1].max(),V[:,1])[:,None]; n=noise(V[:,0]*2.3,V[:,2]*2.3+V[:,1]*2)[:,None]; return c*(.62+(top-.62)*k)*(1+.16*n)*np.array([1+0,1,1])
    return f
CROWN={}
def tree(seed,k=1.,lod=0,c=0):
    pc=Piece(); key=(seed%4,lod); 
    if key not in CROWN: CROWN[key]=crown(seed%4+1,(820,130,34)[lod])
    h=1.9*k
    if lod==0:
        pc.add(tube([(0,-.1,0),(.03*k,h*.5,.02),(-.04*k,h*1.05,0),(0,h*1.5,0)],.24*k,8,.13*k),'#5e4230',low=(0,1.5*k,.6)); 
        for a in range(5): q=a*TAU/5+seed; pc.add(tube([(math.cos(q)*.52*k,-.08,math.sin(q)*.52*k),(math.cos(q)*.22*k,.10*k,math.sin(q)*.22*k),(0,.5*k,0)],.05*k,5,.13*k),'#5e4230')
        for a in (.6,2.7,4.6): pc.add(tube([(0,h*.75,0),(math.cos(a)*.6*k,h*1.25,math.sin(a)*.6*k)],.09*k,5,.05*k),'#5e4230')
    else: pc.add(lathe([(.2*k,0),(.14*k,h*1.2)],5 if lod==1 else 4),'#5e4230')
    if lod==0:
        q=tree(seed,k,1,c); pc.append((*q[-1][:3],{**q[-1][3],'lo':1}))
    V,F=CROWN[key]; m=M((0,h+.95*k,0),(0,seed*1.7,0),(1.35*k,1.3*k,1.35*k)); V=V @ m[:3,:3].T+m[:3,3]; pc.add((V,F),leafcol(LEAF[c%6]),sway=(h*.8,h+2.2*k,.6*k) if lod<2 else None,var=.08,**(dict(opt=1) if lod==0 else {})); return pc
def pine(seed,k=1.,lod=1):
    pc=Piece(); n=(9,6,5)[lod]; t=(5,3,2)[lod]; H=4.6*k; pc.add(lathe([(.17*k,0),(.1*k,H*.4)],4),'#4e3627') if lod<2 else 0
    for i in range(t):
        a=i/t; r=(1.25-a*.95)*k; y=H*(.16+.80*a); hh=H*(1.0/t)*1.55; q=[(r*(1+.12*((j%2)*2-1)),0) for j in range(n*2 if lod==0 else n)]; m=len(q); V=[(q[j][0]*math.cos(TAU*j/m+i),y-.10*k*(j%2),q[j][0]*math.sin(TAU*j/m+i)) for j in range(m)]+[(0,min(H*1.04,y+hh),0),(0,y+.12*k,0)]; F=[(j,m,(j+1)%m) for j in range(m)]+([(j,(j+1)%m,m+1) for j in range(m)] if lod==0 else [])
        pc.add((V,F),['#2f6148','#376b4c','#2a5742'][(i+seed)%3],low=(y,y+hh,.72),var=.10,sway=(0,H,.25*k) if lod==0 else None)
    return pc
def lamppost(h=3.0):
    pc=Piece(); ir='#26242e'; pc.add(lathe([(.24,0),(.22,.12),(.10,.22),(.075,.5),(.06,h*.55),(.05,h)],8,(1,)),ir); pc.add(ring(.085,.03,8,4),ir,M((0,h*.55,0))); 
    pc.add(tube([(0,h-.05,0),(0,h+.16,0)],.05,6),ir); pc.add(lathe([(0,0),(.10,0),(.17,.04),(.23,.44),(0,.46)],6,(2,3)),'#ffd98a',M((0,h+.16,0)),glow=('#ffb95a',7,'#fff2d0',.4),var=0)
    pc.add(lathe([(.33,0),(.20,.15),(.06,.24),(.05,.31),(0,.36)],6,(1,)),ir,M((0,h+.60,0))); pc.add(([(math.cos(TAU*k/6)*.33,0,math.sin(TAU*k/6)*.33) for k in range(6)],[(0,k,k+1) for k in range(1,5)]),ir,M((0,h+.60,0)))
    for k in range(6): a=TAU*k/6; pc.add(tube([(math.cos(a)*.17,h+.2,math.sin(a)*.17),(math.cos(a)*.235,h+.62,math.sin(a)*.235)],.016,4,caps=False),ir,opt=1)
    return pc
def well():
    pc=Piece()
    for r in range(4):
        n=11
        for k in range(n): a=(k+(r%2)*.5)/n*TAU; pc.add(bar(.56,.27,.26,.05),STONE[(k*3+r)%4],M((math.sin(a)*.98,.14+r*.27,math.cos(a)*.98),(0,a,0)),var=.14,opt=1)
    n=11
    for k in range(n): a=k/n*TAU; pc.add(box(.62,.14,.44,.05),'#a9a3b2',M((math.sin(a)*1.0,1.16,math.cos(a)*1.0),(0,a,0)),var=.10)
    pc.add(cyl(1.08,1.08,1.12,11),'#8f8999',lo=1)
    pc.add(([(0,.8,0)]+[(math.cos(-TAU*k/12)*.9,.8,math.sin(-TAU*k/12)*.9) for k in range(12)],[(0,k+1,(k+1)%12+1) for k in range(12)]),'#1b3a56',glow=('#2a4c86',.25,'#7fb4dc',.25))
    w_=lathe([(.93,.78),(.93,1.18)],11); pc.add((w_[0],w_[1][:,::-1]),'#6d6779',var=.05) # the shaft, from inside
    for k in (1,-1): pc.add(box(.17,2.75,.17,.03),'#5b3d28',M((k*1.02,2.42,0))); pc.add(box(.10,.75,.10,.02),'#5b3d28',M((k*.72,2.72,0),(0,0,k*.75)))
    pc.add(tube([(-1.2,2.35,0),(1.3,2.35,0)],.09,8),'#6f4a30'); pc.add(tube([(-.16,2.35,0),(.16,2.35,0)],.15,8),'#c8ad7c'); pc.add(tube([(1.3,2.35,0),(1.3,2.05,.12),(1.5,2.05,.12)],.03,5),'#26242e')
    pc.add(tube([(0,2.3,.13),(0,1.50,.13)],.018,4),'#c8ad7c'); pc.add(lathe([(.15,0),(.21,.34),(.18,.34),(0,.28)],9,(1,)),'#7a5232',M((0,1.24,.13))); pc.add(ring(.205,.02,10,4),'#2b2a30',M((0,1.50,.13)))
    rf=Piece(); roofrows(rf,2.3,1.7,1.0,5,6,.22,.10,.06,back=2); pc.put(rf,M((0,2.95,0)),dict(roof='#a5483a',trim='#5b3d28')); return pc
def stall(c1='#d8503c',goods=0):
    pc=Piece(); w,d=3.2,1.6
    for x in (1,-1): pc.add(box(.12,2.45,.12,.025),'#6b472e',M((x*w/2,1.22,d/2))); pc.add(box(.12,2.95,.12,.025),'#6b472e',M((x*w/2,1.47,-d/2)))
    pc.add(box(w+.1,.10,.95,.03),'#9a6a42',M((0,.95,.42)));
    for k in range(8): pc.add(box(w/8-.02,.80,.06,.015),['#8a5b38','#7c5032'][k%2],M(((k+.5)/8*w-w/2,.48,.84)),var=.1)
    n=9
    for k in range(n): # the cloth hangs a little between its poles, with a scalloped edge
        c=c1 if k%2 else '#fff3df'; x0,x1=(k/n-.5)*(w+.5),((k+1)/n-.5)*(w+.5); y=lambda x,t:3.02-t*.62-.10*math.sin(t*PI)*(1+.5*math.sin(x*3)); V=[];F=[]
        for t in (0,.5,1): V+=[(x0,y(x0,t),-d/2-.15+t*(d+.75)),(x1,y(x1,t),-d/2-.15+t*(d+.75))]
        for a in (0,2): F+=[(a,a+2,a+3),(a,a+3,a+1)]
        m=len(V); V+=[V[4],V[5]]+[((x0+x1)/2+math.cos(q)*(x1-x0)/2,V[4][1]-.16+-.12*math.sin(q),V[4][2]+.02) for q in (0,.8,1.57,2.34,PI)]; F+=[(m,m+6,m+5),(m,m+5,m+4),(m,m+4,m+3),(m,m+3,m+2),(m,m+2,m+1)]; pc.add((V,F),c,var=0,sway=(3.3,1.9,.10)); V2=np.array(V)-[0,.02,.015]; pc.add((V2,[f[::-1] for f in F]),c,var=0,sway=(3.3,1.9,.10))
    cols=[['#e0503a','#ff9d3a','#8fbf4a','#f2c84b','#a0467a'],['#d9a05a','#c9803c','#e8c078','#b86f34','#e0b070']][goods]
    for b in range(5): # crates, tipped to the buyer
        x=(b-2)*.62; pc.add(box(.56,.16,.62,.02),'#b98a55',M((x,1.08,.42),(.28,0,0)))
        for k in range(12): u,v=k%3-1,k//3-1.5; pc.add(ball(.09,5,3) if goods==0 else ball(.105,5,3),cols[b],M((x+u*.16,1.20-v*.045+.02*R(k+b),.42+v*.145),(0,k,0),1 if goods==0 else (.8,.7,1.3)),var=.12,opt=k%3==1)
    for b in range(2): pc.add(lathe([(.23,0),(.30,.30),(.25,.30),(0,.22)],10,(1,)),'#b98a55',M((-1.0+b*.75,0,1.25))); [pc.add(ball(.105,5,3),['#8fbf4a','#e8b04a'][b],M((-1.0+b*.75+math.cos(k*1.3)*.13,.32,1.25+math.sin(k*1.3)*.13))) for k in range(5)]
    pc.add(tube([(0,2.72,.55),(0,2.45,.55)],.012,4),'#26242e'); pc.add(lathe([(0,-.14),(.07,-.14),(.11,-.08),(.11,.08),(0,.12)],7),'#ffd98a',M((0,2.36,.55)),glow=('#ffb95a',7,'#fff2d0',.35),var=0); return pc
def cart():
    pc=Piece(); wd='#8a5b38'
    for k in range(5): pc.add(box(2.1,.07,.24,.02),wd,M((0,.72,(k-2)*.25)),var=.10)
    for s in (1,-1):
        for y in (.92,1.14): pc.add(box(2.1,.17,.06,.02),wd,M((0,y,s*.62)),var=.10)
        for x in (-.9,0,.9): pc.add(box(.08,.60,.07,.02),'#6b472e',M((x,.98,s*.67)))
        pc.add(ring(.52,.05,18,5),'#5b3d28',M((-.1,.54,s*.80),(HP,0,0))); pc.add(cyl(.10,.10,.16,8),'#5b3d28',M((-.1,.54,s*.80-.08),(HP,0,0)))
        for k in range(8): a=k*TAU/8; pc.add(plain(.50,.045,.045),'#6f4a30',M((-.1,.54,s*.80),(0,0,a)) @ M((.26,0,0)),opt=k%2)
        pc.add(tube([(1.0,.70,s*.40),(2.3,.30,s*.34)],.045,6),'#6b472e')
    if 'hay' not in CROWN: CROWN['hay']=blob([((0,0,0),(.42,.30,.36)),((.2,.05,.1),.28)],.08,60)
    for k in range(7): pc.add(CROWN['hay'],['#d9b45a','#cda348','#e2c069'][k%3],M((-.75+k*.25,1.08+.14*(k%2),(-.2,.22,0)[k%3]),(0,k*2,0)))
    return pc
def stonework(pc,w,top,low,m,seed,h=.33,l=.70): # a straight wall of stones in courses, w wide, seen from +z, with a flat stone along its top (30 Dec 2026: bare walls under the houses round the square)
    COL=['#cdbdb0','#c0b0a6','#d9cabb','#bdb1a4','#b3a59b','#d2c3ab']; y=top-.13; k=0
    while y>low+.1:
        lo_=max(low,y-h*(.9+.3*R(seed*3+k))); n=max(2,round(w/(l*(.9+.25*R(seed+k*5))))); X=[-w/2-.03]+[-w/2+w*(j+(.5 if k%2 else 0)*(j>0)+.25*(R(seed*7+k*31+j)-.5))/n for j in range(1,n)]+[w/2+.03]
        for j,(a,b) in enumerate(zip(X,X[1:])):
            a+=.014 if j else 0; b-=.014 if j<n-1 else 0
            if b-a<.12: continue
            q=R(seed*11+k*17+j*3); c='#a9b183' if q*37%1>.92 else COL[int(q*6)]; e=.04+.03*R(j*5+k+seed); d=.04; y0,y1=lo_+.014,y-.014; V=[(a+d,y1-d,e),(b-d,y1-d,e),(b-d,y0+d,e),(a+d,y0+d,e),(a,y1,-.01),(b,y1,-.01),(b,y0,-.01),(a,y0,-.01)]
            pc.add((V,[(0,2,1),(0,3,2)]+[t for i in range(4) for t in ((4+i,(i+1)%4,4+(i+1)%4),(4+i,i,(i+1)%4))]),c,m,var=.06,opt=1); pc.add(([(a,y1,.025),(b,y1,.025),(b,y0,.025),(a,y0,.025)],[(0,2,1),(0,3,2)]),c,m,var=.06,lo=1)
        y=lo_; k+=1
    n=max(1,round(w/.95)); [pc.add(box((w+.16)/n-.02,.13,.16,.02),COL[int(R(seed+j)*3)],m @ M((-(w+.16)/2+(w+.16)*(j+.5)/n,top-.065,.03)),var=.05) for j in range(n)]
def chapel(leaf=True): # leaf: with its door
    pc=Piece(); st='#d5cfd8'; dk='#aaa2b4'
    # the nave behind, the tower in front
    for s,(ww,zz) in enumerate(((3.9,3.2),(6.4,1.95),(3.9,3.2),(6.4,1.95))): wall(pc,ww,3.6,zz,0,0,s*HP,3,4,gable=2.0 if s%2==0 else 0,role=st)
    rf=Piece(); roofrows(rf,6.4,3.9,2.1,7,9,.3,.08,.05,back=2); q=M((0,3.55,-3.2)); 
    pc.add(box(4.06,2.6,6.56,.0),'#857a74',M((0,-1.27,0)),var=.05) # its foundation: the ground falls away behind it
    for k,(w_,d_) in enumerate(((4.06,3.28),(6.56,2.03),(4.06,3.28),(6.56,2.03))):
        if k: stonework(pc,w_,.02,-2.5,M((0,0,0),(0,k*HP,0)) @ M((0,0,d_)),k*31+5)
    N=Piece(); N.put(pc); pc.clear(); pc.put(N,M((0,0,-3.2))); pc.put(rf,q @ M((0,0,0),(0,HP,0)),dict(roof='#56658c',trim='#6a5a50'))
    for s in (1,-1):
        for z in (-1.9,-3.6,-5.3): glassarch(pc,.62,1.5,M((s*1.97,1.5,z),(0,s*HP,0)),0); pc.add(box(.34,2.6,.5,.06),dk,M((s*2.1,1.3,z+.85)))
    for s in range(4): wall(pc,2.7,7.0,1.35,0,0,s*HP,3,8,role=st)
    for x in (1,-1):
        for z in (1,-1): 
            for k in range(9): pc.add(box(.44 if k%2 else .34,.52,.34 if k%2 else .44,.04),dk,M((x*1.27,.3+k*.80,z*1.27)),var=.08,opt=1)
            pc.add(box(.46,1.75,.46,.05),st,M((x*1.10,8.0,z*1.10)))
    for y,w,h in ((4.15,2.95,.18),(7.05,3.1,.28),(8.95,3.1,.30)): pc.add(box(w,h,w,.07),dk,M((0,y,0)))
    for s in range(4): # arches of the belfry
        n=10; r=.90; V=[];F=[]
        for i in range(n+1): a=PI*i/n; V+=[(math.cos(a)*r,8.0+math.sin(a)*r*.80,1.27),(math.cos(a)*.98,8.9,1.27)]
        for i in range(n): a=i*2; F+=[(a,a+1,a+3),(a,a+3,a+2)]
        pc.add((V,F),st,M((0,0,0),(0,s*HP,0))); pc.add((np.array(V)*[1,1,-1]+[0,0,2.26],[f[::-1] for f in F]),st,M((0,0,0),(0,s*HP,0))); U=[(p[0],p[1],z) for p in V[::2] for z in (1.27,.99)]; pc.add((U,[t for i in range(n) for t in ((i*2,i*2+2,i*2+3),(i*2,i*2+3,i*2+1))]),st,M((0,0,0),(0,s*HP,0))) # seen from below
    # the spire, a little curved, in rows
    n=9
    for j in range(n):
        f=lambda v:(1.75*(1-v)**1.18+.02,9.05+4.3*v); (a,y0),(b,y1)=f(j/n),f((j+1)/n)
        V=[];F=[]
        for i in range(8): q=TAU*(i+.5)/8; V+=[(math.cos(q)*(a+.05),y0-.05,math.sin(q)*(a+.05)),(math.cos(q)*b,y1,math.sin(q)*b)]
        for i in range(8): c,d=i*2,((i+1)%8)*2; F+=[(c,c+1,d),(d,c+1,d+1)]
        V+=[(V[i*2][0],V[i*2][1]-.12,V[i*2][2]) for i in range(8)]; F+=[(i*2,((i+1)%8)*2,16+i) for i in range(8)]+[(((i+1)%8)*2,16+(i+1)%8,16+i) for i in range(8)]; pc.add((V,F),['#56658c','#4c5b82'][j%2],var=.06)
    pc.add(([(0,8.88,0)]+[(math.cos(TAU*(i+.5)/8)*1.80,8.885,math.sin(TAU*(i+.5)/8)*1.80) for i in range(8)],[(0,i+1,(i+1)%8+1) for i in range(8)]),'#4c5b82') # its foot, from below
    pc.add(ball(.13,8,5),'#e0a93a',M((0,13.4,0))); pc.add(box(.09,.85,.09,.02),'#e0a93a',M((0,13.85,0))); pc.add(box(.46,.09,.09,.02),'#e0a93a',M((0,13.95,0)))
    # clock, door, window of the front
    pc.add(cyl(.62,.62,.10,20),'#f4ecd8',M((0,5.6,1.36),(HP,0,0)),glow=('#ffe0a0',.55,'#ffffff',.1),var=0); pc.add(ring(.64,.07,20,6),dk,M((0,5.6,1.42),(HP,0,0)))
    for k in range(12): a=k*TAU/12; pc.add(plain(.04,.12 if k%3==0 else .07,.02),'#3a2a22',M((math.sin(a)*.50,5.6+math.cos(a)*.50,1.475),(0,0,-a)),opt=1)
    pc.add(plain(.05,.44,.02),'#3a2a22',M((.10,5.77,1.48),(0,0,-.5))); pc.add(plain(.06,.30,.02),'#3a2a22',M((-.12,5.66,1.48),(0,0,1.2)))
    glassarch(pc,.8,1.5,M((0,2.75,1.36)),1); door(pc,0,1.36,2,wd=1.25,h=2.1) if leaf else None; pc.add(box(2.6,.14,1.2,.05),dk,M((0,.04,2.0))); 
    return pc
def glassarch(pc,w,h,m,i): # a window with a round top, coloured glass
    n=8; P=[(-w/2,0),(w/2,0)]+[(math.cos(a)*w/2,h-w/2+math.sin(a)*w/2) for a in np.linspace(0,PI,n)]; pc.add(slab([(p[0]*1.28,-.08+p[1]*1.08) for p in P],.12,.04),'#aaa2b4',m)
    cols=['#ffb648','#ff7a5a','#6fc3e8','#ffd46a','#8fd08a']
    for a in range(2):
        for b in range(4): y0=b*h*.86/4; pc.add(plain(w*.42,h*.86/4-.05,.02),'#2b3a58',m @ M(((a-.5)*w*.46,y0+.14,.075)),glow=(cols[(a*2+b+i)%5],2.0,'#a8c4dc',.12),var=0)
def bridge(): # over the river, three arches; along z, its road at y=0
    pc=Piece(); L=22; w=3.0; f=lambda z:.9*(1-(z/(L/2))**2)
    for s in (1,-1):
        n=30; V=[];F=[]
        for i in range(n+1):
            z=(i/n-.5)*L; q=(i/n*3)%1 if i<n else 1; under=-3.6+2.9*math.sqrt(max(0,1-((q-.5)/.42)**2)) if abs(q-.5)<.42 else -4.2; V+=[(s*w/2,under,z),(s*w/2,f(z)+.62,z)]
        for i in range(n): a=i*2; F+=[(a,a+1,a+3),(a,a+3,a+2)][::1] if s<0 else [(a,a+3,a+1),(a,a+2,a+3)]
        pc.add((V,F),'#9a93a0',low=(-4,.5,.55)); V2=np.array(V)*[-1,1,1]*[1,1,1]; V2[:,0]=s*(w/2-.32); V2[::2,1]=V2[1::2,1]-.7; pc.add((V2,[f_[::-1] for f_ in F]),'#8d8694')
        V2=[(s*(w/2-o),f((i/n-.5)*L)+.62,(i/n-.5)*L) for i in range(n+1) for o in (0,.32)]; pc.add((V2,[t[::-s] for i in range(n) for t in ((i*2,i*2+3,i*2+1),(i*2,i*2+2,i*2+3))]),'#a89a8a') # the top of the wall, under its stones
        for i in range(15): z=((i+.5)/15-.5)*(L-.5); pc.add(box(.46,.16,(L-.5)/15-.02,.04),'#aca5b2',M((s*(w/2-.15),f(z)+.67,z),(math.atan(1.8*z/(L/2)**2),0,0)),var=.10)
        for z in (-L/2,L/2): pc.add(box(.75,1.9,.75,.08),'#9a93a0',M((s*w/2,.4,z))); pc.add(lathe([(.16,0),(.21,.36),(0,.38)],6,(1,)),'#ffd98a',M((s*w/2,1.36,z)),glow=('#ffb95a',8,'#fff2d0',.4),var=0); pc.add(lathe([(.30,0),(0,.28)],6),'#26242e',M((s*w/2,1.72,z)))
    n=30; V=[] # the vaults, seen from a boat: from one side to the other, open below only where the water is
    for i in range(n+1):
        z=(i/n-.5)*L; q=(i/n*3)%1 if i<n else 1; under=-3.6+2.9*math.sqrt(max(0,1-((q-.5)/.42)**2)) if abs(q-.5)<.42 else -4.2; V+=[(-w/2,under,z),(w/2,under,z)]
    pc.add((V,[t for i in range(n) for t in ((i*2,i*2+1,i*2+3),(i*2,i*2+3,i*2+2))]),'#8a8290')
    for e in (-1,1): pc.add(([(-w/2,-4.2,e*L/2),(w/2,-4.2,e*L/2),(w/2,f(L/2),e*L/2),(-w/2,f(L/2),e*L/2)],[(0,1,2),(0,2,3)] if e>0 else [(0,2,1),(0,3,2)]),'#9a93a0') # and its two ends, in the banks
    V=[];F=[]
    for i in range(23): z=(i/22-.5)*L; V+=[(-w/2+.2,f(z),z),(w/2-.2,f(z),z)]
    for i in range(22): a=i*2; F+=[(a,a+2,a+3),(a,a+3,a+1)]
    pc.add((V,F),'#a89a8a'); 
    for i in range(24):
        for s in (1,-1): z=(i/23-.5)*L*.98; pc.add(box(1.1,.05,.78,.03),STONE[(i*5+s)%4],M((s*.62+(R(i)-.5)*.1,f(z)+.02,z),(math.atan(1.8*z/(L/2)**2)*1,0,0)),var=.12,opt=1)
    return pc
def castle():
    pc=Piece(); st='#b9b2c0'; rf='#5c6c96'
    def tower(x,z,r,h,k,o=0):
        pc.add(lathe([(r*1.1,-6),(r,0),(r,h),(r*1.22,h+.5),(r*1.22,h+1.5),(0,h+1.5)],12,(1,2,3,4)),st,M((x,0,z))); pc.add(lathe([(r*1.1,.02),(r*1.42,0),(r*.7,k*.5),(0,k)],12,(1,)),rf,M((x,h+1.4,z)))
        for q in range(3): a=q*2.1+.9+o; y=h*(.45+.2*q); pc.add(plain(.55,1.1,.2),'#26384e',M((x,0,z)) @ M((0,0,0),(0,a,0)) @ M((0,y,r*1.02)),**GLASS(q))
        pc.add(tube([(x,h+1.3+k,z),(x,h+2.9+k,z)],.07,4),'#2b2a30'); pc.add(([(x,h+2.9+k,z),(x+1.5,h+2.55+k,z),(x,h+2.2+k,z)],[(0,2,1),(0,1,2)]),'#d8503c',sway=(0,1,.6))
    tower(0,0,2.6,13,7); tower(-6.5,3.5,1.9,7.5,5,1); tower(6.5,3.0,1.9,8.5,5,2); tower(-3.6,-4.5,1.6,11,5,.5); tower(3.8,-4,1.6,12,5.5,3)
    for a,b,h in (((-6.5,3.5),(6.5,3),5.2),((-6.5,3.5),(-3.6,-4.5),5.5),((6.5,3),(3.8,-4),5.5)):
        x,z=(a[0]+b[0])/2,(a[1]+b[1])/2; L=math.hypot(a[0]-b[0],a[1]-b[1]); ry=-math.atan2(b[1]-a[1],b[0]-a[0]); pc.add(plain(L,h+6,1.2),st,M((x,h/2-3,z),(0,ry,0)),low=(-6,4,.7))
        for k in range(int(L/1.5)): pc.add(plain(.75,.8,1.3),st,M((x,0,z),(0,ry,0)) @ M(((k+.5)*1.5-L/2,h+.35,0)))
    pc.add(slab([(-1.2,0),(1.2,0),(1.2,1.9),(.7,2.8),(0,3.1),(-.7,2.8),(-1.2,1.9)],.4,.1),'#3a2a22',M((0,0,3.93)),glow=('#ffb64d',.8,'#000000',0)); pc.add(plain(7,8,6),st,M((0,3,-1))); q=Piece(); roofrows(q,7,6,3.4,4,3,tiles=False); pc.put(q,M((0,7,-1)),dict(roof=rf,trim='#6a5a50')); return pc
def mill(): # the sails are the game's, they turn
    pc=Piece(); pc.add(lathe([(2.5,0),(2.2,2.6),(1.9,5),(1.65,7.0),(0,7.0)],14,(3,)),'#efe4cf',low=(0,3,.8)); pc.add(lathe([(2.72,-2.2),(2.55,.7),(2.42,.75)],14,(1,)),'#8b8794'); 
    pc.add(lathe([(1.5,.02),(1.95,0),(1.8,.3),(1.2,1.4),(.35,2.0),(0,2.05)],14,(1,2)),'#8d5a3c',M((0,6.9,0))); FC=TAU/14; pc.add(slab([(-.68,0),(.68,0),(.68,1.6),(.47,1.99),(0,2.18),(-.47,1.99),(-.68,1.6)],.5,.01),'#8b8794',M((0,0,0),(0,FC,0)) @ M((0,0,2.21))); door(pc,0,2.45,1,m=M((0,0,0),(0,FC,0))); pc.add(tube([(1.02*.78,1.98,1.9),(1.02*.78,2.05,2.73)],.03,5),'#26242e',M((0,0,0),(0,FC,0))); 
    for a,y in ((1,3.6),(-1,2.6),(-1,5),(4,4.4)): window(pc,0,0,0,.6,.7,1,box_=False,shut=False,m=M((0,0,0),(0,a*FC,0)) @ M((0,y,2.445-.113*y),(-.112,0,0))) # each in the middle of a side of the tower
    pc.add(tube([(0,7.7,1.0),(0,7.75,2.6)],.16,7),'#5b3d28'); return pc
def fence(p,q,gate=0):
    pc=Piece(); p,q=np.array(p,float),np.array(q,float); L=np.hypot(*(q-p)); n=max(1,int(L/1.7)); ry=-math.atan2(q[1]-p[1],q[0]-p[0])
    for i in range(n+1): c=p+(q-p)*i/n; y=float(ground(*c)); pc.add(box(.12,1.0,.12,.03),'#7a5a40',M((c[0],y+.42,c[1]),(0,i,.05*(R(i)-.5))),var=.1)
    for i in range(n):
        a,b=p+(q-p)*i/n,p+(q-p)*(i+1)/n; ya,yb=float(ground(*a)),float(ground(*b))
        for y in (.40,.74): pc.add(tube([(a[0],ya+y,a[1]),(b[0],yb+y+.03,b[1])],.045,5),'#8a6a4c',var=.1)
    return pc

# ---------- the whole of it ----------
INNER=[(-1.02,13.3,'eaves'),(-.70,14.1,'shop'),(-.12,13.9,'gable'),(.22,13.6,'eaves'),(.56,14.0,'gable'),(.90,13.6,'eaves'),(1.24,14.0,'shop'),(1.90,14.0,'eaves'),(2.24,13.6,'gable'),(2.58,14.0,'eaves'),(2.92,13.6,'shop'),(3.26,13.9,'eaves'),(-2.45,13.6,'gable'),(-2.12,13.5,'shop')]
CH=(-3.6,-16.4)
LAMPS=[(5.7,-8.0),(-6.3,-8.1),(9.3,3.2),(-9.2,3.4),(4.4,9.6),(-4.4,9.6)]
def layout():
    meta=dict(chim=[],glow=[],posts=[]); gnd=lambda x,z:'ground%d'%(int((math.atan2(z,x)+PI*1.25)//HP)%4); near=lambda x,z:'near%d'%(int((math.atan2(z,x)+PI*(1+1/12))//(PI/6))%12); far=lambda x,z:('far%d' if math.hypot(x,z)<46 else 'land%d')%(int((math.atan2(z,x)+PI*1.125)//(PI/4))%8)
    def landc(V):
        x,z=V[:,0],V[:,2]; r=np.hypot(x,z); g1,g2,g3,wd,sand=[hexc(c) for c in ('#5f8f48','#7aa552','#86a350','#3f6a44','#b7a47c')]; n=noise(x/11,z/11)[:,None]; m=noise(x/37+9,z/37)[:,None]; c=g1*(1-(n+1)/2)+g2*(n+1)/2; c=c*(1-smooth(0,.6,m))+g3*smooth(0,.6,m); w=smooth(150,215,r)[:,None]; c=c*(1-w)+wd*w; s=(np.exp(-((z-river(x))/8.2)**4)*(r>30))[:,None]; return (c*(1-s)+sand*s)*(1+.10*noise(x/3,z/3)[:,None])
    # the square: earth, cobbles in rings, kerb
    def sq(u,v): r=.02+u*17.5; a=v*TAU; x,z=r*math.cos(a),r*math.sin(a); return (x,float(ground(x,z))-.03*(r<10.6),z)
    def sqc(V):
        r=np.hypot(V[:,0],V[:,2]); d=np.array([offroad(x,z) for x,z in zip(V[:,0],V[:,2])]); mor,dirt,gr=hexc('#8d8279'),hexc('#a08a6c'),hexc('#5f8a48'); k=smooth(10.2,10.9,r)[:,None]; g=(smooth(11.6,13.2,r)*smooth(1.5,2.6,d))[:,None]; n=noise(V[:,0]*1.1,V[:,2]*1.1)[:,None]; return (mor*(1-k)+dirt*(1-g)*k)*(1+.13*n)+landc(V)*g*k
    V,F=grid(20,56,sq); F=F[:,::-1]; c=V[F].mean(1); nm=np.array([gnd(a,b) for a,_,b in c]); [W[n_].add((V,F[nm==n_]),sqc,var=0,opt=1) for n_ in sorted(set(nm))]; [W[n_].add((V,F[nm==n_]),sqc,var=0,lo=1) for n_ in sorted(set(nm))]
    i=0; r=.34
    while r<10.4:
        s=.60+.028*r; n=max(5,int(TAU*r/(s*1.06)))
        for k in range(n):
            a=(k+R(int(r*50))*1.)/n*TAU+(R(i)-.5)*.05; w=TAU*r/n*.46; d=s*.455; rr=r+(R(i+5)-.5)*.05; x,z=rr*math.cos(a),rr*math.sin(a); e=[(-.55,-1),(.55,-1),(1,-.5),(1,.5),(.55,1),(-.55,1),(-1,.5),(-1,-.5)]; j=lambda q:.93+.12*R(i*3+q)
            top=[(p[0]*w*.80*j(q),.035+.016*R(i+q),p[1]*d*.80*j(q+3)) for q,p in enumerate(e)]; low=[(p[0]*w*j(q),-.06,p[1]*d*j(q+3)) for q,p in enumerate(e)]; V=top+low+[(0,.055,0)]; F=[(16,(q+1)%8,q) for q in range(8)]+[t for q in range(8) for t in ((q,(q+1)%8,q+8),((q+1)%8,(q+1)%8+8,q+8))]
            W[gnd(x,z)].add((V,F),['#a49bab','#948c9f','#b3a8b0','#8b8494','#a89a94'][int(R(i+9)*5)],M((x,0,z),(0,-a+HP,0)),var=.12,opt=1); W[gnd(x,z)].add(([(p[0]*1.08,.02,p[2]*1.08) for p in top],[(0,q+1,q) for q in range(1,7)]),['#a49bab','#948c9f','#b3a8b0','#8b8494','#a89a94'][int(R(i+9)*5)],M((x,0,z),(0,-a+HP,0)),var=.12,lo=1); i+=1
        r+=s
    print('stones',i); meta['roads']=[]
    for P in RC:
        s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]); L=[]
        for q in np.arange(1.5,34,2.): x,z=np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1]); L+=[round(float(x),2),round(float(ground(x,z))+.05+min(math.hypot(x,z),120)*.0022,3),round(float(z),2)]
        meta['roads'].append(L)
    for k in range(64): a=(k+.5)/64*TAU; x,z=10.75*math.cos(a),10.75*math.sin(a); W[gnd(x,z)].add(bar(1.0,.30,.2,.05),'#a59fae',M((x,0,z),(0,-a+HP,0)) @ M((0,0,0),(-HP,0,0)),var=.12) if offroad(x,z)>1.5 else None
    # houses round it
    for i,(a,rr,kind) in enumerate(INNER):
        x,z=rr*math.cos(a),rr*math.sin(a); ry=math.atan2(-x,-z); m=M((x,float(ground(x,z)),z),(0,ry,0)); w=3.9+.6*R(i+3) if kind!='gable' else 3.7+.5*R(i); W[near(x,z)].put(house(i,w,3.5+.5*R(i+8),3.8,kind),m,paints(i))
        gab=kind!='eaves'; c=m @ np.array([w*.28 if not gab else w*.24,3.7+.5*R(i+8)+1.0+1.9,-3.8*(.16 if not gab else .22),1]); meta['chim'].append([round(float(q),2) for q in c[:3]])
    chm=M((CH[0],float(ground(*CH))-.05,CH[1]),(0,math.atan2(-CH[0],-CH[1]),0)); W[near(*CH)].put(chapel(),chm,paints(3)); meta['bell']=[round(float(q),3) for q in (chm @ np.array([0,8.72,0,1]))[:3]]; meta['bellry']=math.atan2(-CH[0],-CH[1])
    pl=lambda p,x,z,ry=0,ch=None,tint=None,k=1.: W[ch or near(x,z)].put(p,M((x,float(ground(x,z)),z),(0,ry,0),k),tint)
    pl(well(),7.6,-5.9,.5); pl(stall(),-7.7,-5.7,.93); pl(stall('#46618c',1),-9.6,-.6,1.5); pl(cart(),9.3,-1.4,2.0)
    for i,(x,z) in enumerate(LAMPS): pl(lamppost(),x,z,i); meta['glow'].append([x,3.38,z,1.])
    for i,(x,z,k) in enumerate([(10.6,.9,1.25),(-10.7,1.9,1.2),(9.0,7.2,1.15),(-9.2,7.0,1.3),(.4,-12.3,.85),(-9.9,-8.2,.8)]): pl(tree(i,k,0,i),x,z,i)
    # flowers and grass at the feet of the walls
    TF=[(np.array([(math.cos(q)*.05,0,math.sin(q)*.05),(math.cos(q+2)*.05,0,math.sin(q+2)*.05),(math.cos(q)*.16,.30+.08*(q%2),math.sin(q)*.16)]),[(0,1,2),(0,2,1)]) for q in (0,1.3,2.5,3.7,5)]
    for i in range(210):
        a=R(i)*TAU; r=11.2+R(i+500)*1.2 if i<120 else 11.4+R(i+500)*5; x,z=r*math.cos(a),r*math.sin(a)
        if offroad(x,z)<1.7: continue
        m=M((x,float(ground(x,z)),z),(0,i,0),.8+R(i+2)*.7)
        for q in TF: W[near(x,z)].add(q,['#74a852','#86b85c','#629a48'][i%3],m,opt=i%2,low=(0,.3,.8),sway=(0,.35,.05))
        if i%2: W[near(x,z)].add(ball(.065,5,3),['#ff7f9f','#ffd35c','#ffffff','#b58af0'][i%4],m @ M((.03,.33,0)))
    # two masts, the rope between them with the lantern of the table, strings of small lights and pennants
    MA=[(-10.35,.55),(10.35,.15)]
    for i,(x,z) in enumerate(MA):
        y=float(ground(x,z)); b=Piece(); b.add(lathe([(.42,0),(.40,.30),(.17,.42),(.14,3),(.10,8.3)],10,(1,2)),'#6f4a30',M((0,0,0))); b.add(ball(.17,8,6),'#e0a93a',M((0,8.42,0))); [b.add(ring(.155-.004*k,.03,10,4),'#e0a93a',M((0,.9+k*2.2,0))) for k in range(4)]
        n=6; L=1.7; V=[];F=[]
        for k in range(n+1): t=k/n; w=.42*(1-t); V+=[(t*L,8.12+w-.10*t+.05*math.sin(t*5),.10*math.sin(t*6)),(t*L,8.12-w-.10*t+.05*math.sin(t*5),.10*math.sin(t*6))]
        for k in range(n): a=k*2; F+=[(a,a+1,a+3),(a,a+3,a+2)]
        for F_ in (F,[f[::-1] for f in F]): b.add((V,F_),['#d8503c','#46618c'][i],var=0,sway=(0,1,1.2))
        W[near(x,z)].put(b,M((x,y,z)))
    def string(a,b,sag,n,flags,bulbs):
        a,b=np.array(a,float),np.array(b,float); pt=lambda t:a+(b-a)*t-np.array([0,sag*4*t*(1-t),0]); ch=near(*((a+b)/2)[[0,2]]); W[ch].add(tube([pt(t) for t in np.linspace(0,1,15)],.018,4,caps=False),'#2a2436',var=0); d=(b-a)/np.linalg.norm(b-a)
        for k in range(1,n):
            p=pt(k/n)
            if abs(p[0])<.5 and flags==2: continue
            if (k%2 or not flags) and bulbs: c=['#ffd76a','#ff9d7a','#9fdcff','#ffe9b0'][k%4]; W[ch].add(ball(.085,6,5),c,M((p[0],p[1]-.11,p[2]),(0,0,0),(1,1.15,1)),glow=(c,2.6,c,.45),var=0); W[ch].add(plain(.05,.07,.05),'#2a2436',M((p[0],p[1]-.02,p[2])),var=0); meta['bulb'].append([round(float(p[0]),2),round(float(p[1])-.11,2),round(float(p[2]),2),.42])
            elif flags: q=d*.15; V=[p-q,p+q,p-np.array([0,.40,0])]; c=['#d8503c','#ffd35c','#46618c','#fff3df','#4d8a5a'][(k//2)%5]; [W[ch].add((V,[f]),c,var=0,sway=(float(p[1]),float(p[1])-.4,.35)) for f in ((0,2,1),(0,1,2))]
    meta['bulb']=[]; tl=(MA[0][0],float(ground(*MA[0]))+8.0,MA[0][1]); tr=(MA[1][0],float(ground(*MA[1]))+8.0,MA[1][1]); mid=(0,7.46,.4)
    string(tl,mid,.22,12,2,1); string(mid,tr,.22,12,2,1); top=lambda i:(LAMPS[i][0],3.72,LAMPS[i][1])
    string(tl,top(1),.8,14,0,1); string(tr,top(0),.25,14,0,1); string(top(1),top(0),.75,14,0,1); string(tl,top(5),.8,14,1,0); string(tr,top(4),.8,14,1,0)
    # benches, barrels, crates
    for x,z,ry in ((-5.2,-9.6,.5),(6.0,8.8,3.7),(-6.4,8.4,2.5)):
        b=Piece(); [b.add(box(1.6,.06,.17,.02),'#8a5b38',M((0,.46,(k-1)*.19))) for k in range(3)]; [b.add(box(1.6,.13,.05,.02),'#8a5b38',M((0,.70+k*.2,-.30),(-.15,0,0))) for k in range(2)]; [b.add(box(.09,.95,.09,.02),'#26242e',M((s*.65,.45,-.27),(-.12,0,0))) for s in (1,-1)]; [b.add(box(.08,.44,.08,.02),'#26242e',M((s*.65,.21,.2))) for s in (1,-1)]; pl(b,x,z,ry)
    for i,(x,z) in enumerate([(-5.9,-7.0),(-5.2,-7.5),(10.2,-6.9),(10.8,-6.3),(8.6,-7.9)]): b=Piece(); b.add(lathe([(.28,0),(.37,.42),(.28,.84),(.23,.84),(0,.78)],11,(2,3)),'#7a4d2c'); [b.add(ring(q,.03,12,4),'#2b2a30',M((0,y,0))) for y,q in ((.17,.335),(.67,.335))]; pl(b,x,z,i)
    for i,(x,z) in enumerate([(-6.7,-8.0),(9.6,-7.5)]): b=Piece(); b.add(box(.7,.6,.7,.03),'#a57a48',M((0,.3,0))); b.add(box(.55,.5,.55,.03),'#b98a55',M((.05,.85,.03),(0,.4,0))); pl(b,x,z,i)
    # the land
    rs=[15.5]; 
    while rs[-1]<262: rs.append(rs[-1]+max(1.15,(rs[-1]-12)*.105))
    nr=len(rs)-1; na=132; V=[];F=[]
    for r in rs:
        for k in range(na): a=TAU*k/na; x,z=r*math.cos(a),r*math.sin(a); V.append((x,float(ground(x,z))-(.05 if r<17 else 0),z))
    V=np.array(V)
    for i in range(nr):
        for k in range(na): a,b=i*na+k,i*na+(k+1)%na; F+=[(a,b,a+na),(b,b+na,a+na)]
    F=np.array(F); 
    c=V[F].mean(1); 
    nm=np.array([far(a,b) for a,_,b in c])
    for n_ in sorted(set(nm)): W[n_].add((V,F[nm==n_]),landc,var=0)
    # roads, laid on the land
    for ri,P in enumerate(RC):
        keep=np.hypot(P[:,0],P[:,1])>10.5; P=P[keep]; n=len(P); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); V=[]
        for i in range(n):
            d=np.array([-t[i,1],t[i,0]]); r=np.hypot(*P[i])
            for q,s in enumerate((-1,-.45,.45,1)): p=P[i]+d*s*(1.5+.12*(R(i*4+q+ri)-.5)+.0*r); y=float(ground(*p)); V.append((p[0],y+(.05+min(r,120)*.0022)*(1 if abs(s)<1 else .2),p[1]))
        F=[t_ for i in range(n-1) for q in range(3) for t_ in ((i*4+q,i*4+q+1,i*4+q+4),(i*4+q+1,i*4+q+5,i*4+q+4))]; V=np.array(V); F=np.array(F)
        def rc(V): return hexc('#b39a78')*(1+.12*noise(V[:,0]*.9,V[:,2]*.9)[:,None])
        cz=V[F].mean(1)
        if ri==0: # not under the bridge
            F=F[(cz[:,2]>-43)|(cz[:,2]<-65)]; cz=V[F].mean(1)
        nm=np.array([far(a,b) for a,_,b in cz])
        for n_ in sorted(set(nm)): W[n_].add((V,F[nm==n_]),rc,var=0)
    # streets: houses on both sides, going down the hill
    ci=20; taken=[(rr*math.cos(a),rr*math.sin(a),3.2) for a,rr,_ in INNER]+[(CH[0]*1.15,CH[1]*1.2,5)]
    for ri,P in enumerate(RC):
        s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]); at=lambda q:np.array([np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])])
        for k in range(5):
            for sd in (1,-1):
                q=10.5+k*5.7+(.8 if sd>0 else 0)+R(ci)*1.0; p=at(q); d=at(q+.5)-p; d/=np.hypot(*d); o=np.array([-d[1],d[0]])*sd; c=p+o*(4.0+R(ci+3)*1.0); x,z=c; ci+=1
                if abs(z-river(x))<13 or any(math.hypot(x-a,z-b)<3.0+e for a,b,e in taken): continue
                taken.append((x,z,2.0)); ry=math.atan2(-o[0],-o[1]); W[far(x,z)].put(cottage(ci,3.7+R(ci+1)*.8),M((x,float(ground(x,z))-.15,z),(0,ry,0)),paints(ci)); meta['chim'].append([round(x,2),round(float(ground(x,z))+6.2,2),round(z,2)]) if k<3 else 0
            if k%2==0: q=at(9+k*5.7+2.6); x,z=q+np.array([1.9,.6]); W[far(x,z)].put(lamppost(2.8),M((x,float(ground(x,z)),z))); meta['glow'].append([round(x,2),round(float(ground(x,z))+3.2,2),round(z,2),.8])
    for i in range(26): # and some between the streets, in their gardens
        a=R(i+800)*TAU; r=21+R(i+900)*13; x,z=r*math.cos(a),r*math.sin(a)
        if offroad(x,z)<5 or any(math.hypot(x-p,z-q)<3.4+e for p,q,e in taken): continue
        taken.append((x,z,2.2)); W[far(x,z)].put(cottage(i+70),M((x,float(ground(x,z))-.2,z),(0,R(i)*6,0)),paints(i+4))
    # bridge, mill, castle
    bz=float(river(10.6)); W[far(10,-50)].put(bridge(),M((10.75,float(ground(10.4,bz+12))+.15,bz),(0,-.03,0))); meta['glow']+= [[round(10.75+s*1.5,2),round(float(ground(10.4,bz+12))+1.7,2),round(bz+e*11,2),.9] for s in (1,-1) for e in (1,-1)]
    W[far(-44,-43)].put(mill(),M((-44,float(ground(-44,-43))-.1,-43),(0,.75,0),1.25),paints(1)); mm=M((-44,float(ground(-44,-43))-.1,-43),(0,.75,0),1.25) @ np.array([0,7.75,2.75,1]); meta['mill']=[round(float(q),3) for q in mm[:3]]+[.75,1.25]
    W[far(32,-142)].put(castle(),M((32,float(ground(30,-142))+.5,-142),(0,.12,0),1.25))
    # farms and hamlets with a light in the window
    HM=[(-95,-85),(70,-88),(-60,-128),(100,-45),(-105,20),(85,45),(-55,80),(40,95),(-120,-40),(5,-165),(120,-110)]
    for i,(x0,z0) in enumerate(HM):
        for k in range(6 if i%2 else 8):
            x,z=x0+(R(i*9+k)-.5)*26,z0+(R(i*7+k+40)-.5)*20
            if abs(z-river(x))<12 or offroad(x,z)<3: continue
            W[far(x,z)].put(hut(i*8+k),M((x,float(ground(x,z)),z),(0,R(k+i)*6,0),1.15),paints(i+k)); taken.append((x,z,3))
    # fields
    fc=['#cdb75a','#8fb052','#aebf5c','#dcc66a','#6f9a48','#b99c4c','#93a95a','#a8854c']; nf=0; rects=[]
    def cut(x0,z0,x1,z1,i):
        w,d=x1-x0,z1-z0
        if max(w,d)<17+R(i)*13 or i>10**7: rects.append((x0,z0,x1,z1,i)); return
        k=.36+.28*R(i*3+1)
        if w>d*(.8+.4*R(i+2)): cut(x0,z0,x0+w*k,z1,i*2); cut(x0+w*k,z0,x1,z1,i*2+1)
        else: cut(x0,z0,x1,z0+d*k,i*2); cut(x0,z0+d*k,x1,z1,i*2+1)
    cut(-200,-200,200,200,1); wx=lambda a,b:(a*.94+b*.30+11*float(noise(b/46,a/71+3)),b*.95-a*.22+11*float(noise(a/50+8,b/60)))
    for x0,z0,x1,z1,i in rects:
        x,z=wx((x0+x1)/2,(z0+z1)/2); r=math.hypot(x,z)
        if not 46<r<184 or abs(z-river(x))<17 or offroad(x,z)<10 or noise(x/52+5,z/52+2)>.22 or math.hypot(x+45,z+43)<17 or math.hypot(x-31,z+142)<26 or any(math.hypot(x-p,z-q)<11+e for p,q,e in taken if e!=3.2) or R(i+77)<.18: continue
        gx,gz=max(2,int((x1-x0)/4.5)),max(2,int((z1-z0)/4.5)); f=lambda u,v:(lambda p:(p[0],0,p[1]))(wx(x0+.7+u*(x1-x0-1.4),z0+.7+v*(z1-z0-1.4))); g=drape(grid(gx,gz,f),ground,.12+r*.0024); a,b,c=g[0][g[1][0]]; g=(g[0],g[1][:,::-1]) if np.cross(b-a,c-a)[1]<0 else g
        W[far(x,z)].add(g,fc[int(R(i+5)*8)],var=.08); nf+=1
        if R(i+9)<.22 and r<125:
            for k in range(5): p=f(.18+.16*k,.3+.4*(k%2)); W[far(x,z)].add(lathe([(.9,0),(1.0,.5),(.6,1.3),(0,1.7)],6),'#d9b860',M((p[0],float(ground(p[0],p[2])),p[2])))
        for q,((u0,v0),(u1,v1)) in enumerate((((-.03,-.03),(1.03,-.03)),((-.03,-.03),(-.03,1.03)))):
            if R(i*3+q)<.55: continue
            t=np.linspace(0,1,5); mid=[]
            for k in t: p=f(u0+(u1-u0)*k,v0+(v1-v0)*k); mid.append((p[0],float(ground(p[0],p[2]))+.45,p[2]))
            W[far(x,z)].add(tube(mid,.62,4,caps=False),'#4a7a40',var=.12)
            for k in range(4):
                if R(i+k*7+q)>.45: p=f(u0+(u1-u0)*(k+.5)/4,v0+(v1-v0)*(k+.5)/4); W[far(x,z)].put(tree(i+k,.9+.5*R(k+i),2,(i+k)%5),M((p[0],float(ground(p[0],p[2])),p[2])),**(dict(opt=1) if k%2 else {}))
    print('fields',nf)
    # trees and woods
    nt=0
    for i in range(3000):
        a=R(i+3)*TAU; r=17.5+(R(i+7001)**.62)*200; x,z=r*math.cos(a),r*math.sin(a); f=float(noise(x/52+5,z/52+2)); wood=f>.18 or r>178
        if offroad(x,z)<2.8 or abs(z-river(x))<9 or math.hypot(x+45,z+43)<9 or math.hypot(x-31,z+142)<15 or any(math.hypot(x-p,z-q)<1.7+e for p,q,e in taken): continue
        if not wood and R(i+11)>(.5 if r<44 else .10): continue
        k=.9+R(i+5)*.7; pn=noise(x/30,z/30)>.05 or r>150
        if nt>500: break
        lod=1 if r<40 else 2; p=pine(i,k*(1.2 if r>60 else 1),lod) if pn else tree(i,k*(1.25 if r>60 else 1),lod,i); W[far(x,z)].put(p,M((x,float(ground(x,z))-.1,z),(0,i,0)),**(dict(opt=1) if r>52 and (nt%2 or r>95 and nt%4) else {})); nt+=1
    print('trees',nt)
    for i in range(5): a=[.4,2.0,3.6,4.35,5.4][i]; p=(19*math.cos(a),19*math.sin(a)); q=(26*math.cos(a+.18),26*math.sin(a+.18)); W[far(*p)].put(fence(p,q)) if offroad(*p)>3 and offroad(*q)>3 else 0
    # mountains, two ranges
    for lay,(R0,h0,na,c1,c2,snow) in enumerate(((268,30,120,'#4d7a68','#6d9484',99),(345,74,132,'#6a7ea6','#8f9cc0',44))):
        V=[];F=[]; rows=(0,.35,.62,.84,1.)
        for j,q in enumerate(rows):
            for k in range(na):
                a=TAU*k/na; pk=abs(noise(k/na*(23 if lay else 17)+lay*7,lay*3+.5))*1.0+.45*abs(noise(k/na*61+3,1.5+lay)); pk=(1-pk)*1.0; hh=h0*(.35+.9*pk); rr=R0-(1-q)*(46+16*lay)+10*float(noise(k*.9,j*2.7+lay)); y=-4+hh*q**1.25+(3+4*lay)*float(noise(k*1.7,j*3.1+lay))*(0<j<4); V.append((rr*math.cos(a),y,rr*math.sin(a)))
        for j in range(4):
            for k in range(na): a,b=j*na+k,j*na+(k+1)%na; F+=[(a,b,a+na),(b,b+na,a+na)] if (j+k)%2 else [(a,b,b+na),(a,b+na,a+na)]
        V=np.array(V); F=np.array(F)
        # every face its own colour, as rock has
        V2=V[F].reshape(-1,3); F2=np.arange(len(V2)).reshape(-1,3); cy=V[F].mean(1); fc_=hexc(c1)*(1-smooth(0,h0,cy[:,1])[:,None])+hexc(c2)*smooth(0,h0,cy[:,1])[:,None]; sn=smooth(snow-7,snow+5,cy[:,1]+9*noise(cy[:,0]/14,cy[:,2]/14))[:,None]; fc_=fc_*(1-sn)+hexc('#f4f6fb')*sn; col=np.repeat(fc_,3,0); W['hills'].add((V2,F2),lambda V,col=col:col,var=0)
    # the river
    def rv(u,v): x=-255+u*510; return (x,WATER,float(river(x))+(v-.5)*(-15))
    W['water'].add(grid(90,3,rv),'#3f7f9c',var=0); return meta
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 32; t=time.time(); meta=layout(); W.build(); print(W.count(),round(time.time()-t,1),'s',flush=True)
    import pickle; pickle.dump((W.data,meta),open('/tmp/village.pkl','wb'))
    ALL=list(W.data); res={}; W.hidden(); W.proxy=[lathe([(0,2.0),(2.15,2.0),(2.15,2.12),(0,2.12)],20,(1,2)),lathe([(0,.35),(.3,.35),(.25,2.0),(0,2.0)],10)]
    for night in (1,0):
        W.scene(night)
        if night:
            W.sky('#6a5a9a','#24307a',.80); W.light('SUN',(5,9,-9),'#a9bcff',1.9,.06)
            for x,y,z,k in meta['glow']: W.light('POINT',(x,y+.55,z),'#ffb060',150*k,.25)
        else: W.sky('#ffe6c4','#8ec5f2',1.0); W.light('SUN',(-10,12,7.5),'#ffe9c4',4.2,.03)
        G=[n for n in ALL if n.startswith('ground')]; W.stand(); lit=W.bake(G,smp*2); W.noproxy()
        # how much lighter the ground is once the table has gone (the winners' stage stands there): 1 to 6, four bits for the night and four for the day, kept where the leaves keep their sway
        bare=W.bake(G,smp*2)
        for n in G: a,b=[film(l[n]*W.data[n]['A'],1.25 if night else .92).mean(1)+.004 for l in (lit,bare)]; W.data[n].setdefault('S2',np.zeros(len(a),int)); W.data[n]['S2']+=np.round(np.clip(np.log(b/a)/math.log(6),0,1)*15).astype(int)*(16 if night else 1)
        if night: W.light('SPOT',(0,5.4+1.9,.4),'#ffca80',900,.3).data.spot_size=2.5
        lit.update(W.bake([n for n in ALL if n not in G],smp)); res[night]={n:film(lit[n]*W.data[n]['A']+W.data[n]['E'][:,:3] if night else lit[n]*W.data[n]['A']+W.data[n]['E'][:,3:],1.25 if night else .92) for n in ALL}
    for n in G: W.data[n]['S']=W.data[n].pop('S2')/255.
    pickle.dump(res,open('/tmp/village-lit.pkl','wb')); write(out+'/village',W,res[1],res[0],meta); print(round(time.time()-t),'s')
