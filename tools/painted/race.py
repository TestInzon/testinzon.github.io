"""race.py : what stands at the race day circuit, in the painted style (13pages/style-check.md), an Australian country show: gantry over the line, pits, grandstand, big wheel (frame, rim, gondolas),
lap board, the desk with the verse, a rostrum for the flag, striped stalls, tyres, cones, flag poles, the posts of the word arches. Their fronts look to +z. No word is painted on them: words are drawn by
the page, in English or Korean.   python race.py NAME OUT.json [LOD]"""
import rays; from iron import *; import chunky as K
from farm import bale,TIN,TIMBER,CREAM,old
RED='#c4493a'; BLUE='#3f86b5'; GOLD='#e8b13c'; TEAL='#3f9a92'; DARK='#3c4048'; IRON='#5a5d68'; WOODC='#b9814e'
fine=lambda a,b,c:(a,b,c)[K.LOD]
def foot(k,x,z,w=.62,h=.42): k.add(box(w,h,w,.06),STONE,'#c5b9a8',M((x,h/2-.08,z)),var=.05); k.add(box(w*.74,.10,w*.74,.03),STONE,'#d8cdbb',M((x,h-.04,z)),var=.03)
def gantry(H=4.75,X=6.75):
    k=Kit()
    for s in (1,-1):
        foot(k,s*X,0,.86,.5); k.add(box(.40,H+.9,.40,.05),WOOD,CREAM,M((s*X,(H+.9)/2+.3,0)),var=.03)
        [k.add(box(.44,.34,.44,.05),WOOD,RED,M((s*X,y,0)),var=.03) for y in (1.0,1.9,2.8)]; k.add(sweep([(s*(X-.1),H-1.0,0),(s*(X-1.15),H+.05,0)],.20,.20,.04,up=(0,0,1)),WOOD,CREAM,var=.03)
        k.add(ball(.30,fine(12,9,6)),TILE,GOLD,M((s*X,H+1.62,0)),var=0); k.add(box(.56,.14,.56,.04),WOOD,RED,M((s*X,H+1.28,0)),var=0)
    k.add(box(2*X-.3,1.06,.34,.05),WOOD,RED,M((0,H+.62,0)),var=.04); [k.add(box(2*X-.3,.13,.46,.035),WOOD,CREAM,M((0,H+.62+e*.55,0)),var=.03) for e in (1,-1)]
    n=fine(38,38,19); w=(2*X-.5)/n
    for z in (1,-1): # the chequered band
        for j in range(2):
            for i in range(n):
                if (i+j)%2==0: k.add(box(w,.20,.03,.004),PLAIN,'#33363f',M((-X+.25+w*(i+.5),H-.13-.20*j,z*.10),(0,0 if z>0 else PI,0)),var=0)
    k.add(box(2*X-.45,.44,.16,.02),PLAIN,'#f4efe4',M((0,H-.22,0)),var=0)
    # a round shield in the middle, two laurels of flags left and right of it stay to the page's cloth
    for z in (1,-1): m=M((0,H+.86,z*.18),(HP if z>0 else -HP,0,0)); k.add(lathe([(.0,.0),(.86,0),(.92,.03),(.92,.10),(.86,.15),(.74,.15),(.72,.12),(0,.13)],fine(26,16,10),(2,4,5)),TILE,GOLD,m,var=0); k.add(lathe([(.70,.142),(0,.142)],fine(22,14,8)),PLAIN,CREAM,m,var=0); q=Kit(); q.add(slab([(math.sin(-a)*(.52 if i%2==0 else .23),math.cos(-a)*(.52 if i%2==0 else .23)) for i,a in enumerate(-np.arange(10)*TAU/10)][::-1],.05,.012),PLAIN,RED,var=0); k.put(q,M((0,H+.86,z*(.18+.165)),(0,0 if z>0 else PI,0)))
    return k
def pits(seed=3,W=16.4,D=5.6):
    k=Kit(); H=3.1; X=W/2; Z=D/2; k.add(box(W+.5,.66,D+.6,.04),STONE,'#c9c0b2',M((0,-.23,0)),var=.04); wm=walls(X,Z)
    weather(k,wm[2],W,.10,H+.75,BLUE,seed); [weather(k,wm[f],D,.10,H+.25,BLUE,seed+f*7) for f in (1,3)]; k.add(box(W-.2,H+.63,.05,.01),PLAIN,'#e9dcc3',M((0,(H+.63)/2+.1,-Z+.10)),var=.03)
    for f in (1,3): k.add(box(D-.2,H+.13,.05,.01),PLAIN,'#e9dcc3',wm[f]@M((0,(H+.13)/2+.1,-.10)),var=.03) # boards are painted on the outside only: without a lining up to their top one saw the sky through the walls, and their edges as blue dots in it (2 Jan 2027)
    for x in np.linspace(-X+.1,X-.1,4): k.add(box(.30,H+.2,.30,.045),WOOD,CREAM,M((x,H/2+.1,Z-.05)),var=.03); k.add(box(.40,.36,.40,.05),STONE,'#c5b9a8',M((x,.2,Z-.05)),var=.04)
    for x in np.linspace(-X+.1,X-.1,4)[1:3]: k.add(box(.12,H,D-.5,.02),WOOD,'#e2d3b6',M((x,H/2+.1,-.2)),var=.05)
    k.add(box(W+.5,.62,.22,.045),WOOD,RED,M((0,H+.42,Z+.10)),var=.03); [k.add(box(W+.56,.10,.30,.03),WOOD,CREAM,M((0,H+.42+e*.33,Z+.12)),var=.03) for e in (1,-1)]
    a=math.atan2(.55,D+1.1); iron(k,plane((0,H+.72,Z+.55),0,a),W+.9,math.hypot(D+1.3,.62),[TIN[0],TIN[2]],seed+40,rows=3); 
    for x in np.linspace(-X+.1,X-.1,4): k.add(sweep([(x,H-.55,Z+.02),(x,H+.06,Z+.52)],.13,.13,.03,up=(1,0,0)),WOOD,CREAM,var=.03)
    # what stands inside: a bench with tools, a rack of tyres, a barrel, a jack, a car's bonnet under a cloth
    B=np.linspace(-X+.1,X-.1,4); mid=[(B[i]+B[i+1])/2 for i in range(3)]
    for i,x in enumerate(mid):
        k.add(box(3.6,.12,.75,.03),WOOD,WOODC,M((x,.98,-Z+.55)),var=.08); [k.add(box(.14,.9,.6,.02),WOOD,TIMBER,M((x+s*1.6,.5,-Z+.55)),var=.06) for s in (1,-1)]; k.add(box(3.4,1.05,.06,.02),WOOD,'#d9b98a',M((x,1.95,-Z+.16)),var=.04)
        for j in range(fine(7,4,0)): t=-1.4+j*2.8/6*(7/fine(7,4,1)); l=.34+.3*R(j+i*9); k.add(box(.09,l,.04,.012),PLAIN,pick([IRON,RED,'#8b919c',GOLD],j+i*5),M((x+t,2.05,-Z+.22)),var=.05); k.add(box(.22,.12,.05,.02),PLAIN,'#8b919c',M((x+t,2.05+l/2,-Z+.22)),var=0)
        k.add(box(.7,.34,.44,.05),PLAIN,[RED,GOLD,TEAL][i],M((x-1.0,1.21,-Z+.55),(0,.1,0)),var=.03); k.add(box(.72,.05,.46,.015),PLAIN,'#f1ead9',M((x-1.0,1.24,-Z+.55),(0,.1,0)),var=0)
    for s,x in ((1,B[0]+.85),(-1,B[3]-.85)): [tyre(k,M((x,.10+.13+.255*j,-.6+.05*J(j+s))),RED if j%2 else '#f1ead9') for j in range(4)]; [tyre(k,M((x+s*.15,.23+.255*j,.35)),'#f1ead9' if j%2 else BLUE) for j in range(3)]
    barrel(k,M((B[1]+.7,.10,-.9)),Col_(),.33,.86) if False else k.add(lathe([(0,0),(.30,0),(.33,.03),(.33,.28),(.35,.30),(.33,.32),(.33,.58),(.35,.60),(.33,.62),(.33,.86),(.30,.88),(0,.86)],fine(16,10,7),(1,3,4,6,7,9)),TILE,TEAL,M((B[1]+.7,.10,-.9)),var=.02)
    return old(k,.4,.7)
def tyre(k,m,band=None,r=.40,h=.24):
    k.add(lathe([(r*.52,-h*.34),(r*.60,-h/2),(r*.92,-h/2),(r,-h*.30),(r,h*.30),(r*.92,h/2),(r*.60,h/2),(r*.52,h*.34)],fine(16,10,7),(1,2,4,5)),TILE,band if band and K.LOD<9 else '#3a3d46',m,var=.04)
    k.add(lathe([(r*.52,h*.34),(r*.52,-h*.34)],fine(14,9,6)),PLAIN,'#26282f',m,var=0)
def tyres(): # two piles side by side, along z
    k=Kit()
    for i,z in enumerate((-.47,.47)):
        for j in range(3): tyre(k,M((.03*J(i*3+j),.10+.245*j,z+.03*J(i+j*5)),(0,j+i,0)),(RED,'#f3ecdc',RED)[j] if i else ('#f3ecdc',RED,'#f3ecdc')[j],.45,.24)
    return k
def cone():
    k=Kit(); k.add(box(.38,.06,.38,.02),PLAIN,'#d9622f',M((0,.03,0)),var=0); k.add(lathe([(.15,.06),(.115,.24)],fine(12,8,6)),PLAIN,'#e8703a',var=0); k.add(lathe([(.115,.24),(.08,.40)],fine(12,8,6)),PLAIN,'#f6f0e2',var=0); k.add(lathe([(.08,.40),(.045,.56),(.03,.58),(0,.585)],fine(12,8,6),(1,2)),PLAIN,'#e8703a',var=0); return k
def flagpole(h=4.3):
    k=Kit(); k.add(lathe([(.20,-.1),(.20,.10),(.15,.16),(.06,.18)],fine(12,8,6),(1,)),STONE,'#c5b9a8',var=.04); k.add(tube([(0,.1,0),(0,h,0)],.050,fine(8,6,5),.034),WOOD,CREAM,var=.02); k.add(ball(.095,fine(10,7,5)),TILE,GOLD,M((0,h+.05,0)),var=0); return k
def apost(h=4.0): # holds up the word arches; its cloth is the page's
    k=Kit(); foot(k,0,0,.46,.30); k.add(box(.20,h,.20,.035),WOOD,'#fbf3e2',M((0,h/2+.1,0)),var=.02); k.add(box(.32,.12,.32,.035),WOOD,GOLD,M((0,h+.14,0)),var=0); k.add(ball(.13,fine(10,7,5)),TILE,GOLD,M((0,h+.32,0)),var=0); return k
def stand(seed=5,W=10.8): # benches in five rows up to a back wall, a striped awning on four posts
    k=Kit(); X=W/2; n=5; d=.86; h=.42; z0=2.45; deep=n*d; zb=z0-deep; Y=lambda i:.38+h*i
    for i in range(n):
        z=z0-d*(i+.5); y=Y(i); k.add(box(W-.1,.09,d+.04,.02),WOOD,'#c39a68',M((0,y,z)),var=.09); k.add(box(W-.1,h-.01,.06,.015),WOOD,pick([CREAM,'#ecdcbc'],i),M((0,y-.025-h/2,z+d/2-.02)),var=.05) # its board lies on it, it doesn't look out over it: a light line of specks from afar
        k.add(box(W-.9,.08,.34,.025),WOOD,[RED,CREAM,BLUE,CREAM,RED][i],M((0,y+.42,z-.16)),var=.04); [k.add(box(.10,.40,.30,.02),WOOD,TIMBER,M((x,y+.22,z-.16)),var=.05) for x in np.linspace(-X+.9,X-.9,fine(5,4,2))]
    yb=Y(n-1)+.05; k.add(box(W-.1,.44,.08,.02),WOOD,TIMBER,M((0,-.21,z0-.06)),var=.05) # behind the lowest riser, not in one plane with it: that shimmered (the owner, 30 Dec 2026)
    weather(k,M((0,0,zb),(0,PI,0)),W,-.36,yb+1.25,TEAL,seed); k.add(box(W-.1,1.2,.06,.02),WOOD,CREAM,M((0,yb+.65,zb+.06)),var=.05); k.add(box(W+.1,.12,.18,.035),WOOD,CREAM,M((0,yb+1.30,zb)),var=0)
    for s in (1,-1): # its sides: a sloping rail and boards below
        P=[(z0,-.36),(z0,Y(0)+.05),(zb,yb+.02),(zb,-.36)]; Q=[(-z if s>0 else z,y) for z,y in P]; Q=Q if tri_left(Q) else Q[::-1]; k.add(slab(Q,.05,.01),WOOD,TEAL,M((s*(X-.02),0,0),(0,s*HP,0)),var=.04); k.add(sweep([(s*X,Y(0)+.95,z0),(s*X,yb+1.0,zb)],.09,.09,.02,up=(1,0,0)),WOOD,CREAM,var=.02); [k.add(box(.08,.95,.08,.018),WOOD,CREAM,M((s*X,Y(0)+(yb-Y(0))*t+.45,z0+(zb-z0)*t)),var=0) for t in np.linspace(0,1,4)]
    top=yb+2.65; front=top+.55; zf=z0-.6
    for x in np.linspace(-X+.15,X-.15,4): k.add(box(.17,top-.1,.17,.035),WOOD,CREAM,M((x,top/2,zb+.05)),var=.02); k.add(box(.15,front-.3,.15,.03),WOOD,CREAM,M((x,front/2-.05,zf)),var=.02); k.add(sweep([(x,front-.95,zf),(x,front-.12,zf+.75)],.11,.11,.025,up=(1,0,0)),WOOD,CREAM,var=0)
    a=math.atan2(front-top,zf+.9-zb+.4); S=math.hypot(front-top,zf+.9-zb+.4); m=8
    for i in range(m): # cloth in stripes, each its own bow, a scalloped edge
        w=(W+.7)/m; x=-X-.35+w*(i+.5); c=RED if i%2==0 else '#fbf1dc'; b=[(x,front-.02,zf+.95),(x,(front+top)/2-.05,(zf+.95+zb-.4)/2),(x,top,zb-.4)]; k.add(sweep(b,w-.005,.05,.012,up=(0,1,0)),TILE,c,var=.02); k.add(slab([(-w/2,0),(-w/2,-.26),(-w*.25,-.38),(w*.25,-.38),(w/2,-.26),(w/2,0)],.03,.008),TILE,c,M((x,front,zf+.96)),var=0)
    k.add(tube([(-X-.36,front+.01,zf+.95),(X+.36,front+.01,zf+.95)],.05,6),PLAIN,GOLD,var=0); return k
def wheelf(H=9.95): # the big wheel's frame
    k=Kit(); k.add(box(6.4,.34,4.0,.06),WOOD,WOODC,M((0,.17,0)),var=.05); k.add(box(6.6,.14,4.2,.04),WOOD,CREAM,M((0,.36,0)),var=.02); [k.add(box(2.0,.15*(3-i),.32,.03),WOOD,TIMBER,M((0,.075*(3-i),2.1+.30*i+.12)),var=.05) for i in range(3)]
    for z in (1.35,-1.35):
        for s in (1,-1): k.add(sweep([(s*2.9,.3,z*1.18),(0,H,z*.62)],.30,.30,.05,up=(0,0,1)),WOOD,RED,var=.03); k.add(box(.6,.3,.6,.06),STONE,'#c5b9a8',M((s*2.9,.5,z*1.18)),var=0)
        for t in (.30,.58): u=2.9*(1-t); y=.3+(H-.3)*t; zz=z*(1.18-.56*t); k.add(sweep([(-u,y,zz),(u,y,zz)],.18,.18,.035,up=(0,0,1)),WOOD,CREAM,var=.03)
        k.add(lathe([(0,0),(.52,0),(.58,.05),(.58,.16),(.50,.22),(.18,.24),(0,.24)],fine(18,12,8),(1,3)),TILE,GOLD,M((0,H,z*.62+(0.02 if z>0 else -.02)),(HP if z>0 else -HP,0,0)),var=0)
    k.add(tube([(0,H,-1.0),(0,H,1.0)],.16,8),PLAIN,IRON,var=0)
    # a hut for whoever minds it
    q=Kit(); q.add(box(1.1,1.9,1.0,.05),WOOD,BLUE,M((0,.95,0)),var=.03); q.add(box(.7,.7,.06,.02),GLASS,'#8cc6d6',M((0,1.25,.52)),var=0); [q.add(box(w,h,.10,.02),WOOD,CREAM,M((x,y,.52)),var=0) for w,h,x,y in ((.9,.09,0,1.64),(.9,.12,0,.86),(.09,.8,.4,1.25),(.09,.8,-.4,1.25))]; q.add(lathe([(.98,0),(.98,.06),(.10,.62),(0,.66)],4,(0,)),TILE,RED,M((0,1.9,0),(0,PI/4,0)),var=.02); q.add(ball(.10,8),TILE,GOLD,M((0,2.6,0)),var=0); k.put(q,M((2.5,.40,1.35),(0,-.3,0),.9)); return k
def rim(r=7.5): # turns about z
    k=Kit(); N=12
    for z in (.62,-.62):
        k.add(tube([(math.cos(a)*r,math.sin(a)*r,z) for a in np.linspace(0,TAU,fine(49,37,25))],.095,fine(6,5,4)),WOOD,CREAM,var=.02); k.add(tube([(math.cos(a)*r*.56,math.sin(a)*r*.56,z) for a in np.linspace(0,TAU,fine(37,25,13))],.055,5),WOOD,GOLD,var=0)
        for i in range(N): a=i*TAU/N; k.add(sweep([(0,0,z*.9),(math.cos(a)*r,math.sin(a)*r,z)],.10,.07,.018,up=(0,0,1)),WOOD,[RED,BLUE,TEAL][i%3],var=.02)
    for i in range(N):
        a=i*TAU/N; k.add(tube([(math.cos(a)*r,math.sin(a)*r,-.72),(math.cos(a)*r,math.sin(a)*r,.72)],.06,5),PLAIN,IRON,var=0)
        if K.LOD<2:
            b=a+TAU/N; [k.add(tube([(math.cos(a)*r*.56,math.sin(a)*r*.56,z),(math.cos((a+b)/2)*r,math.sin((a+b)/2)*r,z)],.03,4),PLAIN,CREAM,var=0) for z in (.62,-.62)]; [k.add(tube([(math.cos(b)*r*.56,math.sin(b)*r*.56,z),(math.cos((a+b)/2)*r,math.sin((a+b)/2)*r,z)],.03,4),PLAIN,CREAM,var=0) for z in (.62,-.62)]
    k.add(tube([(0,0,-.62),(0,0,.62)],.42,10),TILE,RED,var=0); return k
def gond(c): # hangs from its pivot at 0: a round tub under a parasol
    k=Kit(); n=fine(16,11,8); k.add(lathe([(0,-1.95),(.50,-1.93),(.62,-1.80),(.74,-1.30),(.78,-1.24),(.74,-1.18),(.66,-1.20),(.58,-1.72),(0,-1.74)],n,(1,3,4,5)),WOOD,c,var=.02); k.add(lathe([(.695,-1.52),(.765,-1.30)],n),WOOD,CREAM,var=0) if K.LOD<2 else None
    m=8
    for a in np.arange(4)*HP+PI/4: k.add(sweep([(math.cos(a)*.70,-1.24,math.sin(a)*.70),(math.cos(a)*.62,-.30,math.sin(a)*.62)],.06,.06,.012,up=(0,0,1)),WOOD,CREAM,var=0)
    for i in range(m): a0,a1=i*TAU/m,(i+1)*TAU/m; k.add(hard([([(math.cos(a1)*.92,-.42,math.sin(a1)*.92),(math.cos(a0)*.92,-.42,math.sin(a0)*.92),(0,.02,0)],0),([(math.cos(a0)*.92,-.42,math.sin(a0)*.92),(math.cos(a1)*.92,-.42,math.sin(a1)*.92),(0,-.30,0)],0)]),TILE,c if i%2 else '#fbf1dc',var=0)
    k.add(ball(.09,8),TILE,GOLD,M((0,.04,0)),var=0); return k
def gonda(): return gond(RED)
def gondb(): return gond(BLUE)
def gondc(): return gond(GOLD)
def board(): # the lap board: a dark field in a cream frame under a small roof
    k=Kit()
    for s in (1,-1): foot(k,s*2.7,-.16,.6,.4); k.add(box(.26,4.9,.26,.04),WOOD,CREAM,M((s*2.7,2.45,-.16)),var=.03); k.add(sweep([(s*2.7,.25,-1.3),(s*2.7,2.2,-.2)],.15,.15,.03,up=(1,0,0)),WOOD,TIMBER,var=.03)
    k.add(box(6.0,2.75,.16,.03),WOOD,'#2f4a45',M((0,3.12,.02)),var=.02); [k.add(box(w,h,.26,.045),WOOD,CREAM,M((x,y,.05)),var=.03) for w,h,x,y in ((6.3,.20,0,4.50),(6.3,.24,0,1.74),(.20,2.7,3.05,3.12),(.20,2.7,-3.05,3.12))]
    a=.42; [iron(k,plane((0,4.62,s*.62),0 if s>0 else PI,a),6.9,.78,[RED,'#b8402f'],11+s,rows=1) for s in (1,-1)]; roll(k,[(-3.5,4.99,0),(3.5,4.99,0)],.08,GOLD); [k.add(ball(.13,8),TILE,GOLD,M((s*3.55,4.99,0)),var=0) for s in (1,-1)]; return k
def desk(): # where one takes a verse: a board under a little roof, a shelf with an open book
    k=Kit()
    for s in (1,-1): k.add(box(.13,2.35,.13,.025),WOOD,CREAM,M((s*.88,1.12,0)),var=.02); foot(k,s*.88,0,.34,.26)
    k.add(box(1.72,1.16,.09,.02),WOOD,'#2f4a45',M((0,1.52,0)),var=.02); [k.add(box(w,h,.14,.025),WOOD,RED,M((x,y,.02)),var=.02) for w,h,x,y in ((1.86,.12,0,2.12),(1.86,.12,0,.92),(.11,1.2,.82,1.52),(.11,1.2,-.82,1.52))]
    a=.50; [iron(k,plane((0,2.26,s*.42),0 if s>0 else PI,a),2.3,.56,[GOLD,'#dba432'],21+s,rows=1) for s in (1,-1)]; roll(k,[(-1.16,2.55,0),(1.16,2.55,0)],.05,RED)
    k.add(box(1.0,.06,.36,.02),WOOD,WOODC,M((0,.80,.22),(.18,0,0)),var=.03); [k.add(box(.30,.035,.26,.01),PLAIN,'#fffaf0',M((s*.155,.862,.23),(.18,0,s*-.10)),var=0) for s in (1,-1)]; k.add(box(.66,.03,.30,.008),PLAIN,'#7a3b2e',M((0,.842,.23),(.18,0,0)),var=0); return k
def rostrum(): # one stands on it and waves the flag
    k=Kit(); k.add(box(1.7,.12,1.5,.03),WOOD,WOODC,M((0,.62,0)),var=.06); [k.add(box(1.6,.17,.05,.012),WOOD,CREAM if j%2 else RED,M((0,.14+.19*j,.745)),var=.03) for j in range(3)]; [k.add(box(.05,.17,1.4,.012),WOOD,CREAM if j%2 else RED,M((s*.80,.14+.19*j,0)),var=.03) for j in range(3) for s in (1,-1)]
    [k.add(box(.12,.72,.12,.02),WOOD,TIMBER,M((sx*.74,.30,sz*.66)),var=.03) for sx in (1,-1) for sz in (1,-1)]; [k.add(box(1.0,.14*(2-i)+.10,.30,.02),WOOD,TIMBER,M((0,(.14*(2-i)+.10)/2,-.90-.28*i)),var=.05) for i in range(2)]
    [k.add(box(.09,.95,.09,.02),WOOD,CREAM,M((sx*.76,1.12,.66)),var=0) for sx in (1,-1)]; k.add(box(1.7,.09,.11,.022),WOOD,CREAM,M((0,1.58,.66)),var=0); return k
def tent(seed=1): # a striped stall: a counter all round, a pointed roof
    k=Kit(); n=8; r=1.72; h=2.15
    for i in range(n):
        a=(i+.5)*TAU/n; c,s=math.cos(a),math.sin(a); k.add(box(.09,h,.09,.02),WOOD,CREAM,M((c*r,h/2,s*r)),var=0); b=i*TAU/n+TAU/n; m=M((math.cos(b)*r*.94,0,math.sin(b)*r*.94),(0,HP-b,0)); w=2*r*math.sin(PI/n)-.05
        if i!=3: k.add(box(w,.92,.07,.015),WOOD,RED if i%2 else CREAM,m@M((0,.48,0)),var=.03); k.add(box(w+.10,.07,.42,.02),WOOD,WOODC,m@M((0,.97,.02)),var=.04)
        R0=r+.42; P=[(math.cos(i*TAU/n+PI/n+t*TAU/n)*q,y,math.sin(i*TAU/n+PI/n+t*TAU/n)*q) for q,y,t in ((R0,h-.02,1),(R0,h-.02,0),(R0*.5,h+.62,0),(R0*.5,h+.62,1))]; T=(0,h+1.75,0); col=RED if i%2 else '#fbf1dc'
        k.add(hard([(P,0),([P[3],P[2],T],0),([P[1],P[0],P[3],P[2]],0),([P[2],P[3],T],0)]),TILE,col,var=0); mid=[(P[0][q]+P[1][q])/2 for q in range(3)]; k.add(hard([([P[1],P[0],(P[0][0],h-.26,P[0][2]),(mid[0],h-.40,mid[2]),(P[1][0],h-.26,P[1][2])],0),([(P[1][0],h-.26,P[1][2]),(mid[0],h-.40,mid[2]),(P[0][0],h-.26,P[0][2]),P[0],P[1]],0)]),TILE,'#fbf1dc' if i%2 else RED,var=0)
    k.add(ball(.13,9),TILE,GOLD,M((0,h+1.82,0)),var=0); k.add(tube([(0,.1,0),(0,h+1.7,0)],.06,6),WOOD,CREAM,var=0)
    for i in range(fine(9,6,0)): # cakes with coconut, jugs
        a=.9+i*.62; q=M((math.cos(a)*r*.93,1.01,math.sin(a)*r*.93),(0,-a,0)); k.add(box(.17,.13,.17,.03),PLAIN,'#7a4a30' if i%3 else '#f3c04a',q@M((0,.07,0)),var=.05); k.add(box(.16,.03,.16,.01),PLAIN,'#fbf6ea',q@M((0,.145,0)),var=0)
    return k
NAMES='gantry pits stand wheelf rim gonda gondb gondc board desk rostrum tent tyres cone flagpole apost bale'.split(); SOLID='pits stand wheelf board desk rostrum tent'.split()
if __name__=='__main__':
    K.lod(int(sys.argv[3]) if len(sys.argv)>3 else 0); k=globals()[sys.argv[1]](); d=build(k,cull=True,rays=48); save(d,sys.argv[2]); print(sys.argv[1],len(d['F']),'triangles')
