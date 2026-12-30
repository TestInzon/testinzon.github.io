"""halls.py : the village's activity houses in the painted style (the owner, 30 Dec 2026, "Stylised houses like this", "Team fortress 2 style almost"; each keeps what one knows it by, its place, its door and its sign).
showdown: Fast & Victorious, a yellow racing hall under a blue and white barrel roof, a chequered arch over its front, two flags. Made of the houses' own pieces (homes.py), in the same four finenesses. pack.py OUT halls packs them.
The gate and the sign over it hang there already (village.py, gateshow and signshow; FITS in tools/blender/places/square.py): the front leaves them their room."""
import homes as H
from homes import *
YEL=['#f2b632','#f7c445','#e9a728','#f4bd3b']; DARK_='#26304f'; CREAM_='#fbf0da'; BLU=['#3f6fbf','#4a7ccc','#3763ad']; RED='#d2503a'
def flag_(k,x,z,h,s,seed): # a tall pole of turned timber, a chequered cloth that waves away from the house
    F=H.FINE; k.add(lathe([(.16,-.1),(.16,.12),(.12,.17),(.065,.24),(.055,h-.1),(.045,h)],(10,7,5,4)[F],(1,)),WOOD,CREAM_,M((x,0,z)),var=0); k.add(ball(.10,8,5),PLAIN,'#e9b745',M((x,h+.07,z)),var=0)
    n,m=((9,5),(6,4),(6,4),(3,2))[F]; W,T=1.55,.98; P=lambda u,v:np.array([x+s*(.07+u*W),h-.16-(1-v)*T-.10*u*u-.05*math.sin(u*5+seed),z+.17*math.sin(u*6.2+seed+v*.5)*u**.6])
    for q in (0,1):
        L=[]
        for i in range(n):
            for j in range(m):
                if (i+j)%2==q: a=[P(i/n,j/m),P((i+1)/n,j/m),P((i+1)/n,(j+1)/m),P(i/n,(j+1)/m)]; L+=[(a,0),(a[::-1],0)]
        k.add(hard(L),PLASTER,(DARK_,CREAM_)[q],var=.03)
    [k.add(_ring(x,h-.16-T*t,z),PLAIN,'#e9b745',var=0) for t in (.04,.96)] if F<2 else None
def _ring(x,y,z): return tube([(x-.07,y,z),(x+.07,y,z)],.03,5)
def tyres(k,x,z,n,seed): # a stack, each a little out of line, one with a white wall
    F=H.FINE
    for i in range(n): k.add(lathe([(.22,0),(.40,.02),(.46,.08),(.46,.19),(.40,.25),(.22,.27),(.19,.13),(.22,0)] if F<2 else [(.20,0),(.45,.04),(.45,.23),(.20,.27)],(16,11,8,6)[F],(1,3)),PLAIN,'#343a48',M((x+.05*J(seed+i),.02+i*.265,z+.05*J(seed+i+9))),var=.05); F<2 and k.add(lathe([(.30,.262),(.36,.262)] if 0 else [(.29,.268),(.37,.262)],(16,11)[F]),PLAIN,('#e9e2d2','#5a6274')[i%2],M((x+.05*J(seed+i),.02+i*.265,z+.05*J(seed+i+9)))@M(r=(0,0,0)),var=0)
def drum(k,x,z,col,seed): # an oil drum with two bands and a lid
    F=H.FINE; k.add(lathe([(.30,0),(.325,.02),(.325,.24),(.35,.27),(.325,.30),(.325,.52),(.35,.55),(.325,.58),(.325,.80),(.33,.83),(.30,.85),(.29,.81),(0,.81)] if F<2 else [(.33,0),(.33,.83),(0,.83)],(16,11,8,6)[F],(1,)),PLAIN,col,M((x,-.02,z),(0,seed,.02*J(seed))),var=0)
def cone(k,x,z):
    F=H.FINE; k.add(box(.42,.05,.42,.015),PLAIN,'#3a4152',M((x,.03,z),(0,.4,0)),var=0); k.add(lathe([(.16,0),(.115,.20)],(12,8,6,4)[F]),PLAIN,'#ee7a35',M((x,.05,z)),var=0); k.add(lathe([(.117,.20),(.085,.34)],(12,8,6,4)[F]),PLAIN,CREAM_,M((x,.05,z)),var=0); k.add(lathe([(.086,.34),(.04,.54),(0,.55)],(12,8,6,4)[F]),PLAIN,'#ee7a35',M((x,.05,z)),var=0)
def pump_(k,x,z): # an old petrol pump: a round glass on top
    F=H.FINE; m=M((x,0,z),(0,-.35,.02)); k.add(box(.66,.12,.52,.03),STONE,'#c9bca9',m@M((0,.04,0)),var=0); k.add(box(.50,1.18,.38,.06),PLAIN,RED,m@M((0,.68,0)),var=0); k.add(box(.56,.12,.44,.04),PLAIN,CREAM_,m@M((0,1.30,0)),var=0)
    k.add(slab([(-.17,0),(.17,0),(.17,.34),(-.17,.34)],.035,.012),PLAIN,CREAM_,m@M((0,.78,.19)),var=0); F<2 and k.add(slab([(math.cos(t)*.115,math.sin(t)*.115) for t in np.linspace(0,TAU,(17,11)[F])[:-1]],.02,.006),PLAIN,'#46618c',m@M((0,.95,.225)),var=0); F==0 and k.add(sweep([(0,.95,.25),(.06,1.02,.25)],.02,.012,.003,up=(0,0,1)),PLAIN,CREAM_,m,var=0)
    k.add(lathe([(.07,0),(.09,.06),(.20,.12),(.25,.28),(.20,.44),(.07,.51),(0,.51)] if F<2 else [(.09,.04),(.25,.28),(.09,.51),(0,.51)],(14,9,7,5)[F]),PLAIN,'#fff3cf',m@M((0,1.36,0)),var=0)
    F<3 and k.add(tube([(.26,1.05,.05),(.40,.95,.12),(.42,.45,.16),(.36,.22,.12),(.30,.42,.02),(.27,.70,0)],.028,(7,5,4)[F]),PLAIN,'#343a48',m,var=0)
def showdown(seed=23):
    k=Kit(); F=H.FINE; X,Z,HE=3.12,2.42,2.42; A=2.86; tr=CREAM_; c=Col(wood=tr,accent=BLU[0],roof=BLU,dark='#5a4a42',wall=YEL[0]); F0=.46
    top=lambda t,g=0.:(math.cos(t)*(X+g),HE+math.sin(t)*(A+g)); half=lambda y:X if y<HE else X*math.sqrt(max(0,1-((y-HE)/A)**2)); crown=lambda x:HE+A*math.sqrt(max(0,1-(x/X)**2)); wm=walls(X,Z)
    # ── a foot of stones all round, a sill on it ──
    [stones(k,wm[f]@M((0,0,.05)),w+(.14 if F==0 else .292),F0,c,seed+f*3,1,.13,-.40,.60) if f else [stones(k,wm[0]@M((s*(X+1.44)/2,0,.05)),X-1.44+.07,F0,c,seed+40+s,1,.13,-.40,.60) for s in (1,-1)] for f,w in enumerate((2*X,2*Z,2*X,2*Z))]
    # ── front and back: upright boards up to the round crown, dark joints, each its own yellow; the front leaves the gate its room ──
    for f in (0,2):
        n=(17,17,9,3)[F]; w=2*X/n; k.add(hard([([(half(HE)*-1,.0,.0),(X,.0,.0)]+[(*top(t),0) for t in np.linspace(0,PI,(19,13,9,7)[F])],0)]),WOOD,'#9c6a1c',wm[f],var=0) if F<2 else None
        for j in range(n):
            a,b=-X+j*w+.012*(F<2),-X+(j+1)*w-.012*(F<2); y0=.40; g=1.36
            gate=f==0 and (abs((a+b)/2)<g); arch=lambda x:.10+2.0+1.0*math.sqrt(max(0,1-(x/1.42)**2)) if abs(x)<1.42 else .4
            lo=[(a,arch(a)-.10),((a+b)/2,arch((a+b)/2)-.10),(b,arch(b)-.10)] if gate else [(a,y0),(b,y0)]
            up_=[(b,crown(b)-.03),((a+b)/2,crown((a+b)/2)-.03),(a,crown(a)-.03)]
            if min(p[1] for p in up_)<=max(p[1] for p in lo)+.05: up_=[(b,max(crown(b)-.03,lo[-1][1]+.05)),(a,max(crown(a)-.03,lo[0][1]+.05))]
            k.add(slab(lo+up_,.055+.02*R(seed+j*3+f)*(F<2),.016),WOOD,YEL[int(R(seed+j*7+f)*4)],wm[f],var=.05)
        band(k,wm[f],2*X+.10,HE+.02,.20,.20,tr,WOOD) if f==2 else [band(k,wm[f]@M((s*(X+1.62)/2,0,0)),X-1.62+.06,HE+.02,.20,.20,tr,WOOD) for s in (1,-1)]
    # ── rays of white timber in the round head, from the sign to the arch ──
    for f in (0,2):
        cy=HE+1.10 if f==0 else HE+.12; r0=1.30 if f==0 else .55
        for i in range(7): t=PI*(i+.5)/7; q=1e9; d=(math.cos(t),math.sin(t)); L=next(r for r in np.arange(r0,5,.03) if abs(d[0]*r)>half(cy+d[1]*r)-.10 or cy+d[1]*r>HE+A-.10); (L-r0>.2) and timber(k,wm[f],[(d[0]*r0,cy+d[1]*r0),(d[0]*L,cy+d[1]*L)],.13,c,seed+i,.12,.115,tr)
    k.add(slab([(math.cos(t)*.62,math.sin(t)*.62) for t in np.linspace(0,PI,(15,11,8,6)[F])],.12,.03),WOOD,tr,wm[2]@M((0,HE+.10,.05)),var=0); F<3 and k.add(slab([(math.cos(t)*.46,math.sin(t)*.46) for t in np.linspace(0,PI,(15,11,8,6)[F])],.03,.01),GLASS,'#5b86ae',wm[2]@M((0,HE+.16,.17)),var=0)
    # ── the sides: weatherboards in blue, white posts at the corners that lean a little ──
    [weather(k,wm[f],2*Z,F0-.02,HE+.16,BLU[1],seed+f*5,h=.225) for f in (1,3)]
    for sx in (1,-1):
        for sz in (1,-1): k.add(sweep([(sx*(X+.10),.05,sz*(Z+.08)),(sx*(X+.04),HE+.12,sz*(Z+.05))],.27,.27,.045,up=(0,0,1)),WOOD,tr,var=0); k.add(box(.40,.16,.40,.04),STONE,'#d9cbb2',M((sx*(X+.10),.50,sz*(Z+.08))),var=0); k.add(box(.40,.13,.40,.035),WOOD,tr,M((sx*(X+.05),HE+.08,sz*(Z+.05))),var=0)
    # ── the barrel roof: broad lanes of ribbed iron, blue and white, a roll at each lane's edge ──
    N=10; zr=Z+.42; nz=(2,1,1,1)[F]
    for i in range(N):
        t0,t1=PI*i/N,PI*(i+1)/N; col=(BLU[0],CREAM_)[i%2] if i not in (0,N-1) else BLU[2]; m=(5,3,2,1)[F]; rb=.035 if F==0 else 0
        def f_(u,v,t0=t0,t1=t1): t=t0+(t1-t0)*u; a=top(t,.12+rb*math.cos(u*TAU*2.5)); return (a[0],a[1],(1-2*v)*zr)
        k.add(flip(sheet(m*(2 if F==0 else 1),nz,f_)) if 0 else sheet(m*(2 if F==0 else 1),nz,f_),PLASTER,col,var=.05,slot=2 if i%2==0 else 0)
        if F<2 and i: a=top(t0,.15); k.add(sweep([(a[0],a[1],-zr-.02),(a[0],a[1],zr+.02)],.11,.09,.02,up=(math.cos(t0),math.sin(t0),0)),WOOD,'#e4d9c2' if i%2 else '#dfe4ea',var=0)
    T=np.linspace(0,PI,(25,17,11,7)[F]); 
    if F<3: # its underside and the thickness of its ends
        for s in (1,-1): L=[([(*top(a,.02),s*zr),(*top(b,.02),s*zr),(*top(b,.13),s*zr),(*top(a,.13),s*zr)],0) for a,b in zip(T,T[1:])]; k.add(hard([(p if s<0 else p[::-1],e) for p,e in L]),WOOD,c.dark,var=0); L=[([(*top(a,.02),s*zr),(*top(b,.02),s*zr),(*top(b,.02),s*(Z-.02)),(*top(a,.02),s*(Z-.02))],0) for a,b in zip(T,T[1:])]; k.add(hard([(p if s>0 else p[::-1],e) for p,e in L]),WOOD,c.dark,var=0)
    for s in (1,-1): gutter(k,[(s*(X+.24),HE+.02,-zr),(s*(X+.24),HE+.02,zr)],tr); F<3 and [k.add(tube([(s*(X+.24),HE,sz*(zr-.18)),(s*(X+.20),HE-.22,sz*(zr-.30)),(s*(X+.20),.2,sz*(zr-.30))],.055,(8,6,4)[F]),PLAIN,'#dfe4ea',var=0) for sz in (-1,)]
    # ── the arch over the front: two rows of blocks, dark and light, no two quite alike, on two stout feet ──
    n=(22,22,22,11)[F]
    for i in range(n):
        for j in range(2 if F<3 else 1):
            t=PI*(i+.5)/n; g=.02+.30*j+(.15 if F==3 else 0); a=top(t,g); tx=(-math.sin(t)*(X+g),math.cos(t)*(A+g)); ln=math.hypot(*tx); d_=ln*PI/n; w_=.30 if F<3 else .60; dk=(i+j)%2==0
            k.add(box(d_-.012,w_-.012,.30+.05*R(seed+i*3+j)*(F<2),.030),WOOD,(DARK_ if dk else CREAM_) if F<3 else ('#5a6078','#c9c3b6')[i%2],M((a[0],a[1],Z+.33),(0,0,math.atan2(tx[1],tx[0])+.02*J(i*5+j)*(F==0))),var=.05)
    for s in (1,-1): k.add(box(.74,.30,.46,.05),STONE,'#e9dcc2',M((s*(X+.17),HE-.13,Z+.33)),var=0); k.add(sweep([(s*(X+.17),.02,Z+.33),(s*(X+.17),HE-.26,Z+.33)],.44,.34,.05,up=(0,0,1)),WOOD,RED,var=0); k.add(box(.62,.30,.52,.05),STONE,'#c9bca9',M((s*(X+.17),.10,Z+.33)),var=0); F<3 and [k.add(box(.48,.12,.38,.03),WOOD,CREAM_,M((s*(X+.17),y,Z+.33)),var=0) for y in (.86,1.70)]
    k.add(lathe([(.10,0),(.16,.05),(.07,.12),(.16,.26),(.19,.37),(.13,.50),(.03,.62),(0,.63)] if F<2 else [(.12,0),(.19,.37),(0,.63)],(12,8,6,4)[F],(1,)),PLAIN,'#e9b745',M((0,HE+A+.60,Z+.33)),var=0)
    # ── windows: thick white frames, warm lights above ──
    for s in (1,-1): sash(k,wm[0]@M((s*2.24,1.52,.07)),.80,1.06,tr,tr,2,3,['#f2823a','#f7c445'],seed=seed+s); k.add(box(1.02,.24,.26,.03),WOOD,BLU[0],wm[0]@M((s*2.24,.82,.17)),var=0); F<2 and [flowers(k,(0,0,0),lambda d:0,0,0,0) for _ in ()]
    [sash(k,wm[f]@M((x,1.50,.06)),.78,1.00,tr,tr,2,2,['#f2823a','#f7c445'],seed=x+f) for f in (1,3) for x in (-1.15,1.15)]; pdoor(k,wm[2]@M((-1.2,.44,.06)),.86,1.60,BLU[2],tr,seed,['#f7c445'],over=.0 if 0 else .24); sash(k,wm[2]@M((1.1,1.50,.06)),.82,1.00,tr,tr,2,2,seed=seed+5); k.add(box(1.2,.34,.52,.04),STONE,'#c9bca9',M((1.2,.10,-Z-.30)),var=0)
    # ── a louvred lantern on the crown lets the fumes out ──
    y=HE+A+.02; q=Kit(); q.add(box(.92,.50,1.30,.04),WOOD,tr,M((0,.24,0)),var=0); F<3 and [q.add(box(.03,.055,1.02,.01),WOOD,'#8d97a8',M((s*.475,.12+.09*i,0),(0,0,s*.5)),var=0) for s in (1,-1) for i in range((4,4,2)[F])]; [iron(q,plane((s*.62,.44,0),s*HP,.55),1.60,.72,BLU[:2],seed+s,rows=1) for s in (1,-1)]; roll(q,[(0,.83,-.82),(0,.83,.82)],.07,BLU[2]); k.put(q,M((0,y,-.45)))
    # ── what a racing yard has ──
    flag_(k,-X-.95,Z+.55,4.55,-1,seed); flag_(k,X+.95,Z+.55,4.35,1,seed+2.2); tyres(k,-X-.80,.95,3,seed); tyres(k,-X-.95,.02,2,seed+4); drum(k,X+.72,1.35,RED,1.); drum(k,X+.80,.60,BLU[0],2.); cone(k,1.95,Z+1.02) ; cone(k,-2.02,Z+.92); pump_(k,-2.72,Z+1.02) if 0 else pump_(k,X+1.0,-.55)
    k.add(box(.95,.10,.46,.03),WOOD,'#c98d52',M((-X-.62,.62,-1.35),(0,0,0)),var=0) if 0 else None
    return old(k,.5,.7)
NAMES=['showdown']
def made(name,l):
    H.fine(l); k=globals()[name](); thin=(0,.012,.05,.19)[l]; k[:]=[p for p in k if p.get('keep') or sorted(np.ptp(p['L'],axis=0))[1]>thin]; return k
