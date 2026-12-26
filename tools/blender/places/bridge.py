"""bridge.py OUTDIR [samples] : the footpath of the great steel bridge over the harbour, and the harbour itself. y=0 is the paving of the path; the water lies far below.
Facts kept: footpath on the eastern side (+z), eight lanes, two railway tracks in the west, an arch of steel, four granite pylons. One unit is about 1.7 m, so the arch spans 300."""
from land import *
W=World(); SEA=-30.; CX,HALF=90.,150.; ZE,ZW=-7.25,-40.2; Z0=-8.; LANE=2.7; laneZ=lambda i:Z0-1.5-i*LANE; RAIL=(-33.2,-36.6); ST,ST2,ST3='#87909d','#727b89','#9aa3b0'
low=lambda x:-20+72*(1-((x-CX)/HALF)**2); up=lambda x:low(x)+8.5+9*((x-CX)/HALF)**2
def shoreS(x,z): # how far inland: below 0 is water. South in -x, north in +x, headlands on both sides, islands
    x,z=np.asarray(x,float),np.asarray(z,float); s=-78-x-26*np.exp(-((z-70)/26)**2)*0+16*np.sin(z/31+.8)+22*np.sin(z/83+2)-46*np.exp(-((z-62)/20)**2); n=x-256-18*np.sin(z/27)-20*np.sin(z/71+1); f=np.hypot(x-60,z)-352-20*np.sin(np.arctan2(z,x-60)*7); h=lambda a,b,ra,rb:(1-np.sqrt(((x-a)/ra)**2+((z-b)/rb)**2))*min(ra,rb)
    return np.maximum.reduce([s,n,f,h(-60,170,70,36),h(150,214,60,34),h(40,-196,80,34),h(196,-128,46,26),h(66,122,11,8),h(-40,-120,46,26)])
def ground(x,z):
    d=shoreS(x,z); r=np.hypot(np.asarray(x,float)-60,z); return SEA-3.2+3.9*smooth(-5,1.2,d)+np.maximum(0,d-2)*.045*(1.2+noise(np.asarray(x)/37,np.asarray(z)/37))+7*smooth(8,60,d)*(noise(np.asarray(x)/45+4,np.asarray(z)/45)*.5+.5)+30*smooth(330,430,r)
gnd,near,far=sectors()
def P_(p,x,y,z,ry=0,k=1.,**o): W[near(x,z) if math.hypot(x,z)<17.5 else far(x,z)].put(p,M((x,y,z),(0,ry,0),k),**o)
def beam(a,b,w,h,c,ch=None,**o): # a box from a to b
    a,b=np.array(a,float),np.array(b,float); m=(a+b)/2; L=np.linalg.norm(b-a); d=(b-a)/L; s=np.cross([0,1,0] if abs(d[1])<.95 else [0,0,1.],d); s/=np.linalg.norm(s); u=np.cross(d,s); T=np.eye(4); T[:3,0]=d; T[:3,1]=u; T[:3,2]=s; T[:3,3]=m
    if np.linalg.det(T[:3,:3])<0: T[:3,2]=-s
    q=ch or (near(m[0],m[2]) if math.hypot(m[0],m[2])<17.5 else far(m[0],m[2])); W[q].add(girder(L,h,w,max(1,int(L//5))),c,T,**o)
def girder(L,h,w,n,ends=True): # along x, four sides in n pieces, so the light can change along it; no ends inside each other
    V=[];F=[]
    for y0,z0,y1,z1 in ((h/2,w/2,h/2,-w/2),(h/2,-w/2,-h/2,-w/2),(-h/2,-w/2,-h/2,w/2),(-h/2,w/2,h/2,w/2)):
        k=len(V)
        for i in range(n+1): x=-L/2+L*i/n; V+=[(x,y0,z0),(x,y1,z1)]
        for i in range(n): a=k+i*2; F+=[(a,a+2,a+3),(a,a+3,a+1)]
    return np.array(V),np.array(F)
def paving(): # stones of the path, each a little of its own; the ground of the table
    for ix in range(-12,12):
        for iz in range(10):
            x0,z0=ix*1.5+(iz%2)*.4,-6.6+iz*1.52; x1,z1=x0+1.5,z0+1.52; j=.022; c=['#9a96a0','#8f8b97','#a5a0a6','#918a8c'][int(R(ix*13+iz*7)*4)]; f=lambda u,v:(x0+j+(1.5-2*j)*u,.012*math.sin(u*PI)*math.sin(v*PI),z0+j+(1.52-2*j)*v)
            V,F=grid(3,3,f); W[gnd((x0+x1)/2,(z0+z1)/2)].add((V,F[:,::-1]),c,var=.05)
    V,F=grid(24,10,lambda u,v:(-18+36.6*u,-.03,-6.7+15.5*v)); F=F[:,::-1]; c=V[F].mean(1); nm=np.array([gnd(a,b) for a,_,b in c]); [W[q].add((V,F[nm==q]),'#5d5964',var=0) for q in set(nm)]
def longside(x0,x1,n,z0,z1,m_,y,col,skip=None,**o): # a strip of the deck, in pieces small enough for the lamps to show on it
    V,F=grid(n,m_,lambda u,v:(x0+(x1-x0)*u,y,z0+(z1-z0)*v)); F=F[:,::-1]; c=V[F].mean(1); nm=np.array([near(a,b) if math.hypot(a,b)<17.5 else far(a,b) for a,_,b in c])
    if skip: k=np.array([not skip(a,b) for a,_,b in c]); F,nm=F[k],nm[k]
    for q in sorted(set(nm)): W[q].add((V,F[nm==q]),col,var=0,**o)
CAR='#3b3f4d'
def deck():
    for x0,x1,n in ((-300,-120,18),(-120,-40,20),(-40,60,50),(60,140,20),(140,360,22)):
        longside(x0,x1,n,laneZ(7.55)-.9,Z0+.2,8,-.42,CAR); longside(x0,x1,max(6,n//2),-39.4,laneZ(7.55)-.9,4,-.55,'#5a5460'); longside(x0,x1,max(6,n//3),-43.6,-41.0,1,-.05,'#858290')
        longside(x0,x1,n,-6.75,8.85,6,-.05,'#918d98',skip=lambda a,b:abs(a)<17.4)
        for z,h,w,c in ((8.95,.34,.42,'#aaa5ae'),(-6.95,.34,.42,'#aaa5ae'),(laneZ(7.55)-1.1,.8,.4,'#a09ca8'),(-41.0,.5,.3,'#a09ca8'),(-43.6,.5,.3,'#a09ca8')):
            for i in range(n//2): a=x0+(x1-x0)*i/(n//2); b=x0+(x1-x0)*(i+1)/(n//2); W[near((a+b)/2,z) if math.hypot((a+b)/2,z)<17.5 else far((a+b)/2,z)].add(plain(b-a,h,w),c,M(((a+b)/2,h/2-.06 if z>-20 else h/2-.45,z)))
        # the side of the deck and the girders beneath
        for z in (9.3,-43.9):
            for i in range(max(2,n//4)): a=x0+(x1-x0)*i/max(2,n//4); b=x0+(x1-x0)*(i+1)/max(2,n//4); W[far((a+b)/2,z*1.1)].add(plain(b-a,2.4,.5),ST2,M(((a+b)/2,-1.35,z)))
    for x in np.arange(-296,356,10.7): W[far(x,-17)].add(plain(.6,1.8,52),ST2,M((x,-1.7,-17.3)),opt=1 if abs(x)>120 else None) if abs(x)>120 else W[far(x,-17)].add(plain(.6,1.8,52),ST2,M((x,-1.7,-17.3)))
    V,F=grid(30,1,lambda u,v:(-300+660*u,-1.0,-43.6+52.6*v)); W['far4'].add((V,F),'#5d6573',var=0)
    # the lines on the road, rails and sleepers
    for i in range(1,8):
        solid=i in (4,)
        for k in range(-24 if not solid else -14,34 if not solid else 20):
            x=k*5.8 if not solid else k*9.; 
            if abs(x)>150: continue
            W[near(x,laneZ(i-.5)) if math.hypot(x,laneZ(i-.5))<17.5 else far(x,laneZ(i-.5))].add(grid(1,1,lambda u,v:(x+(8.8 if solid else 2.5)*(.5-u),-.40,laneZ(i-.5)+.16*(v-.5))),'#efeadb',var=0)
    for z in (laneZ(-.52),laneZ(7.5)):
        for k in range(-14,20): x=k*9.; W[near(x,z) if math.hypot(x,z)<17.5 else far(x,z)].add(grid(1,1,lambda u,v:(x+9*(.5-u),-.40,z+.13*(v-.5))),'#efeadb',var=0)
    for z in RAIL:
        for k in (.75,-.75):
            for i in range(-14,20): W[far(i*9,z)].add(plain(9,.13,.12),'#b9bfca',M((i*9.,-.42,z+k)))
        for i in range(-26,60): W[far(i*1.6,z)].add(plain(.5,.09,2.4),'#6a5a54',M((i*1.6,-.50,z)),opt=1)
def arch(z,fine):
    n=28; w=2*HALF/n; X=[CX-HALF+i*w for i in range(n+1)]; k=1. if fine else .92
    for i in range(n):
        a,b=X[i],X[i+1]; la,lb,ua,ub=low(a),low(b),up(a),up(b); s=i<n/2
        beam((a,la,z),(b,lb,z),1.15*k,1.05,ST); beam((a,ua,z),(b,ub,z),1.05*k,.95,ST); beam((b,lb,z),(b,ub,z),.62*k,.55,ST2); beam((a,ua if s else la,z),(b,lb if s else ub,z),.55*k,.6,ST2)
        beam((a,(la+ua)/2,z),(b,(lb+ub)/2,z),.20,.18,ST2,opt=1) if fine else None
        if fine and 2<i<18: # lattice between the flanges, and gussets where the bars meet
            for j in range(4): u=(j+.5)/4; p=np.array([a+(b-a)*u,(ua+(lb-ua)*u) if s else la+(ub-la)*u,z+.34]); W[far(*p[[0,2]])].add(ball(.10,4,3),ST3,M(p),opt=1)
        W[far(b,z)].add(plain(1.9,1.9,.72*k+.62),ST2,M((b,lb,z),(0,0,.5))) ; W[far(b,z)].add(plain(1.6,1.6,.7*k+.55),ST2,M((b,ub,z),(0,0,.5)),opt=1)
        if lb>1.2: # the hangers that carry the deck
            y1=lb; ch=near(b,z) if math.hypot(b,z)<17.5 else far(b,z)
            W[ch].add(girder(y1+.4,.42,.50,6),ST2,M((b,(y1-.4)/2,z),(0,0,HP)))
            if fine and abs(b)<26:
                for e in (1,-1): W[ch].add(box(.62,y1+.3,.07,.02),ST,M((b,(y1-.3)/2,z+e*.27)))
                for q in range(int(min(7,y1)/.42)): [W[ch].add(ball(.036,5,3),ST3,M((b+dx,.5+q*.42,z+.315)),opt=1) for dx in (-.24,.24)]
                W[ch].add(box(1.1,.5,.95,.05),'#a09ca8',M((b,.12,z)))
        elif lb<-3 and i%1==0 and a>CX-HALF+1: beam((b,ub if ub<-1 else lb,z),(b,-2,z),.5,.45,ST2)
LAMPS=[]
def braces():
    n=28; w=2*HALF/n
    for i in range(n+1):
        x=CX-HALF+i*w; a,b=low(x),up(x)
        if a>7.5 or a<-4: beam((x,a,ZE),(x,a,ZW),.45,.45,ST2)
        if b>9 or b<-4: beam((x,b,ZE),(x,b,ZW),.45,.45,ST2)
        if i<n:
            y=x+w
            for f in (low,up):
                if min(f(x),f(y))>8.5: m=((x+y)/2,(f(x)+f(y))/2,(ZE+ZW)/2); [beam((x,f(x),q),m,.28,.28,ST2) for q in (ZE,ZW)]; [beam((y,f(y),q),m,.28,.28,ST2) for q in (ZE,ZW)]
        if i in (0,n): continue
        if a>4: W[far(x,ZE)].add(ball(.20,5,4),'#fff2d0',M((x,a-.75,ZE+.2)),glow=('#ffe3a0',5,'#fff6dc',.5),var=0); LAMPS.append([round(x,1),round(a-.75,1),ZE+.2,1.5]); LAMPS.append([round(x,1),round(b+.9,1),ZE,1.2]); W[far(x,ZE)].add(ball(.16,5,3),'#fff2d0',M((x,b+.9,ZE)),glow=('#ffe3a0',5,'#fff6dc',.5),var=0)
    x=CX; W[far(x,0)].add(ball(.42,6,5),'#ff5a4a',M((x,up(x)+3.6,ZE)),glow=('#ff3a30',6,'#ff6a5a',.4),var=0); beam((x,up(x),ZE),(x,up(x)+3.4,ZE),.14,.14,ST2)
    for sgn,c in ((1,'#d8503c'),(-1,'#2f5f9e')): pass
def pylon(s=1): # a granite tower, its base in the water; the front looks to z*s
    pc=Piece(); g1,g2,g3='#b9ab97','#a89a86','#cabca6'; H=27.; y0=SEA-3
    for i in range(15):
        y=y0+i*(H-y0)/15; h=(H-y0)/15; k=1-.012*i; pc.add(box(12.4*k,h-.10,9.6*k,.14),[g1,g3,g1][i%3],M((0,y+h/2,0)),var=.05); pc.add(plain(12.1*k,.14,9.3*k),g2,M((0,y+h-.02,0)))
    pc.add(box(13.2,1.1,10.6,.2),g3,M((0,H+.4,0))); pc.add(box(10.6,1.0,8.2,.2),g1,M((0,H+1.4,0))); pc.add(box(8.6,4.4,6.4,.2),g3,M((0,H+4.0,0))); pc.add(box(9.4,.8,7.2,.18),g1,M((0,H+6.5,0))); pc.add(box(6.6,.9,4.6,.15),g3,M((0,H+7.3,0)))
    for e in (1,-1):
        for k in (-2.9,0,2.9): pc.add(box(1.25,9.5,.35,.1),'#6d6258',M((k,H-8.2,e*4.36)),glow=('#ffcf8a',.28,'#ffffff',0)); pc.add(box(1.75,.5,.6,.08),g3,M((k,H-3.1,e*4.36))); pc.add(box(1.75,.4,.6,.08),g3,M((k,H-13.2,e*4.36)))
        pc.add(box(.35,9.5,1.25,.1),'#6d6258',M((e*5.55,H-8.2,0)))
        for k in (-2.4,0,2.4): pc.add(box(1.1,2.6,.25,.08),'#6d6258',M((k,H+4.0,e*3.2)),glow=('#ffcf8a',.8,'#ffffff',0))
    for a in (1,-1):
        for b in (1,-1): pc.add(box(1.5,H-y0-4,1.5,.15),g3,M((a*5.7,(H+y0-4)/2,b*4.3)),var=.04)
    return pc
WINC=(('#ffcf6a',2.4),('#ffe2a0',2.0),('#cfe4ff',1.7))
def tower(seed,w,h,d,at=None): # a high house of the city, lights in some of its windows
    pc=Piece(); r=lambda n:R(seed*7.7+n); c=['#6d7794','#8a7f92','#5f8296','#93887e','#5a6a8a','#a59a92','#7a95a6'][seed%7]; kind=seed%5; top=h
    pc.add(plain(w,h,d),c,M((0,h/2,0)),low=(0,h*.4,.85)); 
    if kind==0: pc.add(plain(w*.72,h*.12,d*.72),c,M((0,h*1.06,0))); top=h*1.12
    if kind==1: pc.add(plain(w*.8,h*.16,d*.8),c,M((0,h*1.08,0))); pc.add(plain(w*.5,h*.12,d*.5),c,M((0,h*1.22,0))); top=h*1.28
    if kind==2: V=[(-w/2,h,-d/2),(w/2,h,-d/2),(w/2,h,d/2),(-w/2,h,d/2),(-w/2,h*1.13,-d/2),(w/2,h*1.13,-d/2)]; pc.add((V,[(4,3,2),(4,2,5),(0,3,4),(1,5,2),(0,4,5),(0,5,1)]),'#8fb4c4'); top=h*1.1
    if kind==3: pc.add(cyl(w*.36,w*.30,h*.10,10),c,M((0,h,0))); top=h*1.1
    if seed%3==0: pc.add(plain(.25,h*.22,.25),'#c4cad6',M((0,top+h*.11,0))); pc.add(ball(.35,4,3),'#ff5a4a',M((0,top+h*.22,0)),glow=('#ff3a30',5,'#ff6a5a',.3),var=0)
    nx=max(3,int(w/1.9)); ny=max(5,int(h/2.3)); gc='#35475e'
    for s,(ww,dd) in enumerate(((w,d),(d,w),(w,d),(d,w))):
        m=M((0,0,0),(0,s*HP,0)); q=(math.sin(s*HP),math.cos(s*HP))
        if at and all(q[0]*(vx-at[0])+q[1]*(vz-at[1])<-.05*math.hypot(vx-at[0],vz-at[1]) for vx,vz in ((0,0),(-70,170))): continue # nobody ever sees this side
        for j in range(ny): # a band of glass on every floor, some rooms lit
            y=h*(j+.75)/(ny+.6); pc.add(quad(ww*.90,h/ny*.46,dd/2+.03),gc,m @ M((0,y,0)),var=.08,glow=('#5a6ea0',.10,'#9fc4e0',.16),opt=j%2 if ny>14 else None) if False else pc.add(quad(ww*.90,h/ny*.46,dd/2+.03),gc,m @ M((0,y,0)),var=.08,glow=('#5a6ea0',.10,'#9fc4e0',.16))
            for i in range(nx):
                if r(s*301+j*17+i)<.62: continue
                g=WINC[int(r(s*31+j*7+i*3)*3)]; pc.add(quad(ww*.90/nx*.78,h/ny*.36,dd/2+.06),gc,m @ M((ww*.90*((i+.5)/nx-.5),y,0)),var=0,glow=(g[0],g[1],'#b9d8ea',.12))
    return pc
def rail(): # towards the water: a low parapet to lean on, above it taut wires between posts that bend inwards
    for i in range(-22,23):
        x=i*3.; ch=near(x,8.95) if math.hypot(x,8.95)<17.5 else far(x,8.95); fine=abs(x)<26
        W[ch].add(tube([(x,.2,8.95),(x,2.9,8.95),(x,3.5,8.80),(x,3.95,8.38)],.055,6 if fine else 4,.04),'#5b6472'); W[ch].add(ball(.075,5,4),'#5b6472',M((x,3.97,8.36)),opt=1)
        for y,z in ((1.75,8.95),(2.3,8.95),(2.85,8.95),(3.42,8.82),(3.93,8.40)): W[ch].add(tube([(x,y,z),(x+3,y,z)],.014,3,caps=False),'#aab2c0',var=0)
        W[ch].add(tube([(x,1.24,8.95),(x+1.5,1.24,8.95),(x+3,1.24,8.95)],.075,7 if fine else 4,caps=False),'#c3a071' if False else '#8b95a4')
        W[ch].add(plain(3,.08,.10),'#5b6472',M((x+1.5,.36,8.95)))
        if fine:
            for k in range(10): W[ch].add(tube([(x+.3*k+.15,.38,8.95),(x+.3*k+.15,1.2,8.95)],.022,4,caps=False),'#5b6472',opt=k%2 if abs(x)>12 else None) if abs(x)>12 and k%2 else W[ch].add(tube([(x+.3*k+.15,.38,8.95),(x+.3*k+.15,1.2,8.95)],.022,4,caps=False),'#5b6472')
        # towards the road
        W[ch if fine else far(x,-7)].add(tube([(x,.2,-6.9),(x,1.55,-6.9)],.05,5),'#5b6472'); [W[near(x,-6.9) if math.hypot(x,-6.9)<17.5 else far(x,-6.9)].add(tube([(x,y,-6.9),(x+3,y,-6.9)],.034,5,caps=False),'#8b95a4' if y>1.4 else '#5b6472') for y in (.55,.88,1.21,1.55)]
def lamp_(): # a lamp of the bridge, its arm towards -z
    p=Piece(); p.add(lathe([(.24,0),(.26,.12),(.17,.22),(.13,.75),(.16,.82),(.09,.95),(.075,3.0),(.06,4.4)],9),'#36404e'); p.add(tube([(0,4.3,0),(0,4.85,-.05),(0,5.12,-.42),(0,5.10,-.85)],.05,6),'#36404e'); p.add(lathe([(0,.16),(.16,.12),(.34,-.02),(.30,-.03)],10),'#36404e',M((0,5.06,-.95))); p.add(ball(1,9,6),'#ffe9b8',M((0,5.0,-.95),(0,0,0),(.21,.17,.21)),glow=('#ffcf7a',8,'#fff6dc',.45),var=0); p.add(ring(.10,.02,8,4),'#d9a441',M((0,1.0,0))); return p
def bench():
    p=Piece(); [p.add(box(2.5,.06,.14,.02),'#b0713e',M((0,.55,-.20+i*.17)),var=.08) for i in range(4)]; [p.add(box(2.5,.15,.05,.02),'#b0713e',M((0,.82+i*.19,.42+i*.05),(-.2,0,0)),var=.08) for i in range(3)]
    for k in (1.05,-1.05): p.add(tube([(k,0,-.24),(k,.52,-.24),(k,.52,.36),(k,1.3,.55)],.04,6),'#36404e'); p.add(tube([(k,.52,.32),(k,0,.42)],.04,6),'#36404e'); p.add(tube([(k,.52,-.26),(k,.80,-.26),(k,.82,.36)],.035,6),'#36404e')
    return p
def cartc(): # a little coffee cart with a striped roof
    p=Piece(); p.add(box(2.1,1.0,1.05,.06),'#3f8a8a',M((0,.85,0))); p.add(box(2.3,.08,1.25,.03),'#e9c88a',M((0,1.40,0))); [p.add(box(.05,.80,.02,.005),'#2f6b6b',M((-.8+i*.32,.85,.535)),opt=1) for i in range(6)]
    for x in (-.72,.72):
        for z in (.56,-.56): p.add(cyl(.34,.34,.08,14),'#2b2f3a',M((x,.36,z+(.0 if z>0 else -.08)),(HP,0,0))); p.add(cyl(.09,.09,.12,8),'#d9a441',M((x,.36,z-.02 if z>0 else z-.10),(HP,0,0)))
    for x in (-1.0,1.0):
        for z in (.5,-.5): p.add(tube([(x,1.4,z),(x,2.65,z)],.03,6),'#e9e2d2')
    n=10
    for i in range(n):
        c='#d8503c' if i%2 else '#fff3df'; x0,x1=-1.3+2.6*i/n,-1.3+2.6*(i+1)/n
        for s in (1,-1): V=[(x0,3.12,0),(x1,3.12,0),(x1,2.66,s*.86),(x0,2.66,s*.86),(x0,2.44,s*.90),(x1,2.44,s*.90)]; F=[(0,3,2),(0,2,1),(3,4,5),(3,5,2)]; F=F if s>0 else [f[::-1] for f in F]; p.add((V,F),c,var=0,glow=('#ffb060',.12,c,.2)); p.add((V,[f[::-1] for f in F]),c,var=0,glow=('#ffb060',.55,c,.05))
    for s in (1,-1): p.add(([(s*1.3,3.12,0),(s*1.3,2.66,.86),(s*1.3,2.66,-.86)],[(0,2,1) if s>0 else (0,1,2)]),'#fff3df',var=0); p.add(([(s*1.29,3.12,0),(s*1.29,2.66,.86),(s*1.29,2.66,-.86)],[(0,1,2) if s>0 else (0,2,1)]),'#fff3df',var=0)
    p.add(box(.62,.52,.44,.05),'#c9ced8',M((-.55,1.72,-.1))); p.add(cyl(.10,.10,.12,8),'#8b95a4',M((-.55,1.98,-.1))); p.add(box(.40,.07,.12,.02),'#36404e',M((-.55,1.60,.17))); [p.add(cyl(.06,.05,.13,8),['#ffffff','#e8b04a','#ffffff'][i%3],M((.05+i*.17,1.45,.25)),opt=i%2) if i%2 else p.add(cyl(.06,.05,.13,8),'#ffffff',M((.05+i*.17,1.45,.25))) for i in range(5)]
    p.add(lathe([(0,0),(.20,0),(.22,.05),(0,.05)],12),'#c99a63',M((.55,1.45,-.15))); [p.add(ball(.075,6,4),'#c98a44',M((.55+.10*math.cos(i*1.26),1.54,-.15+.10*math.sin(i*1.26)))) for i in range(5)]
    p.add(ball(.13,8,6),'#ffe0a0',M((0,2.42,0)),glow=('#ffc46a',9,'#fff2d0',.4),var=0); p.add(tube([(0,2.55,0),(0,3.0,0)],.012,3),'#36404e'); return p
def scope(): p=Piece(); p.add(lathe([(.20,0),(.20,.06),(.07,.14),(.06,1.0),(.10,1.06)],9),'#8b95a4'); p.add(box(.34,.30,.52,.10),'#3f6e9a',M((0,1.24,0),(-.12,0,0))); [p.add(cyl(.085,.085,.10,9),'#26303c',M((s*.09,1.28,.24),(HP-.12,0,0))) for s in (1,-1)]; [p.add(cyl(.055,.055,.08,8),'#26303c',M((s*.09,1.28,-.32),(HP-.12,0,0))) for s in (1,-1)]; return p
def layout():
    meta=dict(glow=[],bulb=[],chim=[]); paving(); deck(); arch(ZE,1); arch(ZW,0); braces(); rail(); G=lambda x,z:float(ground(x,z))
    for x in (CX-HALF-7,CX+HALF+7):
        for z,s in ((15.6,1),(-50.2,-1)): W[far(x,z)].put(pylon(s),M((x,0,z)))
        meta['glow']+=[[x,5.5,9.6,3.0],[x,5.5,-44,3.0]]
    for x in list(range(-290,-80,22))+list(range(262,356,22)): # the approach on its piers
        for z in (0,-34): y=G(x,z)-1; W[far(x,z)].add(plain(2.6,-1.4-y,5.5),'#b3a692',M((x,(y-1.4)/2,z))); W[far(x,z)].add(plain(3.2,.8,6.2),'#c4b7a2',M((x,-1.9,z)))
    # what stands on the path
    LX=[-45,-33,-21,-9.6,9.9,21,33,45,57]
    for x in LX: P_(lamp_(),x,0,8.35); meta['glow'].append([x,4.55,7.4,.9 if abs(x)>12 else 1.0])
    for i,x in enumerate(range(-250,340,23)):
        for z in (-31.0,): W[far(x,z)].add(tube([(x,-.4,z),(x,5.6,z),(x,6.0,z+1.6)],.10,5,.06),'#36404e'); W[far(x,z)].add(plain(.4,.18,.9),'#ffe9b8',M((x,5.95,z+1.8)),glow=('#ffd48a',8,'#fff6dc',.45),var=0)
        if abs(x)<140: meta['glow'].append([x,5.2,-28.6,1.7]); meta['glow'].append([x+11,5.2,-13.,1.5]); W[far(x+11,-13)].add(plain(.9,.14,.34),'#ffe9b8',M((x+11,5.95,-8.7)),glow=('#ffd48a',8,'#fff6dc',.45),var=0); W[far(x+11,-13)].add(tube([(x+11,5.4,-7.4),(x+11,6.05,-7.9),(x+11,6.05,-8.7)],.05,4),'#36404e')
    P_(bench(),-13.2,0,7.35,0); P_(bench(),13.6,0,7.35,0); P_(cartc(),-10.6,0,3.7,2.0); meta['glow'].append([-10.6,2.0,3.7,.55]); P_(scope(),7.2,0,8.05,0)
    q=Piece(); q.add(lathe([(.30,0),(.34,.1),(.34,.82),(.38,.86),(.38,.95),(.28,.95),(.26,.85)],14),'#2f6b4a'); q.add(ring(.345,.02,14,4),'#d9a441',M((0,.5,0))); P_(q,11.4,0,8.05)
    for x,z in ((-6.4,8.2),(16.6,8.1),(-16.8,8.1),(12.6,-6.36),(-12.4,-6.36)):
        q=Piece(); q.add(lathe([(.40,0),(.52,.48),(.56,.52),(.50,.56),(.46,.50)],8,(1,)),'#c9b9a4'); V,F=blob([((.2*math.cos(k*2.1),.72+.1*(k%2),.2*math.sin(k*2.1)),.27) for k in range(5)]+[((0,.95,0),.24)],.07,260,1,.10,int(x)+20); q.add((V,F),leafcol('#5c9450',1.3),var=0); [q.add(ball(.05,5,3),['#ff8fae','#ffd35c','#ffffff','#c98af0'][k%4],M(tuple(p*1.01+[0,.02,0]))) for k,p in enumerate(V[::16]) if p[1]>.75]; P_(q,x,0,z)
    q=Piece(); q.add(box(1.25,.10,.48,.04),'#2b2430',M((0,.07,0))); q.add(plain(1.15,.03,.40),'#a8432f',M((0,.12,0))); q.add(box(1.25,.44,.08,.04),'#2b2430',M((0,.30,-.30),(-.35,0,0))); [q.add(cyl(.045,.045,.012,7),'#f0c850',M((-.4+R(k)*.8,.14,-.12+R(k+9)*.24))) for k in range(9)]; P_(q,9.4,0,-6.38,0) # a busker's case
    # lights strung over the table, from lamp to lamp and to the steel
    A=(-9.6,4.9,7.9); B=(9.9,4.9,7.9); C=(CX-HALF+4*2*HALF/28,5.4,ZE); D=(CX-HALF+6*2*HALF/28,5.4,ZE); C=(-6.43,5.6,-6.95); D=(4.29,5.6,-6.95); E=(15.0,5.6,-6.95)
    wire(W,meta,near,A,C,.7,9); wire(W,meta,near,B,D,.7,9); wire(W,meta,near,C,D,.5,8); wire(W,meta,near,D,E,.5,8); wire(W,meta,near,A,(-17.1,5.6,-6.95),.7,10)
    # the land round the harbour
    def lc(V):
        x,z=V[:,0],V[:,2]; d=shoreS(x,z); a,b,c=[hexc(q) for q in ('#5f8f5a','#7a9f5c','#4d7d58')]; n=(noise(x/19,z/19)*.5+.5)[:,None]; o=a*(1-n)+b*n; r=smooth(200,360,np.hypot(x,z))[:,None]; o=o*(1-r)+c*r; s=smooth(4.5,1.5,d)[:,None]; o=o*(1-s)+hexc('#c9b795')*s; u=smooth(.5,-2.5,d)[:,None]; return o*(1-u)+hexc('#3f6f78')*u
    rings(W,ground,lc,far,r0=40,r1=440,na=150,cut=lambda c:shoreS(c[:,0],c[:,2])<-9,grow=.075)
    mountains(W,((420,54,140,'#4d7a72','#6f988e',99),(520,70,150,'#6f86ac','#94a6c8',99)),base=SEA-2)
    # the city, both sides of the southern road; houses and trees on every shore
    T=[]; n=0
    for i in range(900):
        x=-100-R(i)*170; z=-150+R(i+311)*250; d=float(shoreS(x,z)); w=7+5*R(i+7); 
        if d<9 or -52<z<18 or any(math.hypot(x-a,z-b)<c+w*.62 for a,b,c in T): continue
        core=math.exp(-((z+88)**2+(x+165)**2)/5200)+.55*math.exp(-((z-50)**2+(x+190)**2)/2600); h=(14+66*core)*(.65+.6*R(i+13))
        W[far(x,z)].put(tower(n,w,h,w*(.8+.4*R(i+5)),(x,z)),M((x,G(x,z)-1,z),(0,(R(i+3)-.5)*.5,0)),opt=1 if False else None) if False else W[far(x,z)].put(tower(n,w,h,w*(.8+.4*R(i+5)),(x,z)),M((x,G(x,z)-1,z),(0,(R(i+3)-.5)*.3,0))); T.append((x,z,w*.62)); n+=1
        if n>=44: break
    print('towers',n); h_=0
    for i in range(4200):
        a=R(i+3)*TAU; r=70+R(i+7001)**.8*330; x,z=r*math.cos(a)+30,r*math.sin(a); d=float(shoreS(x,z))
        if d<2.2 or -52<z<18 and (x<-60 or x>240) or any(math.hypot(x-p,z-q)<c+2 for p,q,c in T): continue
        k=1.7+.7*R(i+5)
        if i%5<2 and d<70: W[far(x,z)].put(hut(i),M((x,G(x,z)-.2,z),(0,math.atan2(-x,-z)+.5*(R(i)-.5),0),k*(.95 if d<20 else 1.1)),paints(i),**(dict(opt=1) if i%4==1 or (r>110 and i%3) else {})); h_+=1
        else: W[far(x,z)].put(tree(i,k*1.25,2,1+i%4) if i%3 else pine(i,k*1.1,2),M((x,G(x,z)-.2,z),(0,i,0)),**(dict(opt=1) if i%5 else {}))
    print('huts',h_)
    for i in range(26): # jetties with a lamp and little boats at the shore
        a=TAU*i/26+.1; r=60
        while float(shoreS(r*math.cos(a)+40,r*math.sin(a)))<-1 and r<400: r+=3
        x,z=r*math.cos(a)+40,r*math.sin(a); 
        if r>=395 or abs(z+17)<44: continue
        W[far(x,z)].add(plain(12,.4,1.8),'#a08058',M((x-6*math.cos(a),SEA+1.0,z-6*math.sin(a)),(0,-a,0))); W[far(x,z)].add(ball(.4,5,4),'#ffe0a0',M((x-11*math.cos(a),SEA+3,z-11*math.sin(a))),glow=('#ffc46a',9,'#fff2d0',.4),var=0); W[far(x,z)].add(plain(.2,2.2,.2),'#5b4636',M((x-11*math.cos(a),SEA+1.8,z-11*math.sin(a))))
    lx,lz=66,122; q=Piece(); q.add(lathe([(2.0,0),(1.7,3),(1.3,8.6),(1.75,8.8),(1.75,9.4),(1.1,9.4),(1.1,11.2)],12,(3,4)),'#f3ead6'); q.add(lathe([(1.86,3.0),(1.62,5.0)],12),'#d8503c'); q.add(lathe([(1.5,11.2),(.9,12.2),(0,13)],10),'#d8503c'); q.add(cyl(.95,.95,1.6,9),'#ffe0a0',M((0,9.5,0)),glow=('#ffd88a',10,'#fff2d0',.4),var=0); W[far(lx,lz)].put(q,M((lx,G(lx,lz)-.3,lz),(0,0,0),1.3)); meta['bulb'].append([lx,round(G(lx,lz)+13.2,1),lz,9])
    s=lambda u:(-1 if u<.5 else 1)*abs(2*u-1)**1.7
    for nm,z0,z1 in (('water',-420,420),): W[nm].add(grid(58,50,lambda u,v:(60+400*s(u),SEA,0+420*s(1-v))),'#3b6f9c',var=0)
    meta['bulb']+=LAMPS+[[x+11,5.95,-8.7,1.4] for x in range(-112,140,23)]+[[x,5.95,-29.2,1.4] for x in range(-135,150,23)]; meta['roads']=[[c for q in np.arange(0,42,4.) for c in (round(float(e*(11+q)),2),0.,z)] for e,z in ((1,-5.075),(-1,-5.075),(1,6.075),(-1,6.075))]; return meta
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; meta=layout(); cfg=dict(lamp=('#ffc27a',330),night=dict(sky=('#7a6aa6','#24357a',1.05),sun=((5,9,-9),'#a9bcff',2.4,.06),extra=[('POINT',(x,17,(ZE+ZW)/2),'#ffd9a0',5200,1.) for x in range(-100,140,30)]+[('POINT',(x,-14,44),'#b9c4ff',14000,3.) for x in range(-100,140,40)]),day=dict(sky=('#ffe9cc','#8ec5f2',1.0),sun=((-10,12,7.5),'#ffecc8',4.2,.03)))
    finish(out,'bridge',W,meta,cfg,smp,after=lambda res:mirror(W,res,'water',(-10,10,30),('#8a78a8','#24357a','#ffe6c0','#6fb6ea')))
