"""beach.py : what stands at the beach road (world/beach/PLAN.md), in the painted style (13pages/style-check.md): the surf club, the lifeguard's tower, the lighthouse, the kiosk, umbrellas, boards, the pier, Norfolk pines.
Each in its own metres, y up, its front to +z; the ground is 0. No word stands on anything: the page writes those, in English or Korean.   python beach.py NAME OUT.json [LOD]"""
import rays; from iron import *; import chunky as K
from farm import TIN,TIMBER,CREAM,old,walls,stump
from harbour import ring,coil,oar,rope,barrel,C_
RED='#d8452f'; GOLD='#f2bd35'; TEAL='#2f9b9a'; BLUE='#3b8fc4'; SAND='#ead3a0'; WHITE='#fbf6ea'; IRON='#4c505c'; WET='#6f5a48'; BOARD='#c49a6c'; GREY='#a59a8a'; DARK='#3e4a52'
fine=lambda a,b,c=None:(a,b,b if c is None else c)[K.LOD]
import iron as I_
def weather(k,m,w,y0,y1,col,seed,half=None,h=.205): # every board close by, broader ones some way off, one plain wall from afar
    if K.LOD<2: return I_.weather(k,m,w,y0,y1,col,seed,half=half,h=h*(1 if K.LOD==0 else 2))
    if half is None: return k.add(hard([([(-w/2,y0,0),(w/2,y0,0),(w/2,y1,0),(-w/2,y1,0)],0)]),WOOD,col,m,var=0)
    Y=np.linspace(y0,y1,9); H=[min(w/2,max(.01,half(y))) for y in Y]; k.add(hard([([(-a,p,0),(a,p,0),(b,q,0),(-b,q,0)],0) for a,b,p,q in zip(H,H[1:],Y,Y[1:])]),WOOD,col,m,var=0)
def iron(k,m,w,S,cols,seed,**o):
    if K.LOD==0: return I_.iron(k,m,w,S,cols,seed,**o)
    if K.LOD==1: return I_.iron(k,m,w,S,cols,seed,**dict(o,p=.55,rows=1))
    k.add(box(w,S,.07,.01),TILE,cols[0],m@M((0,S/2,0)),var=0)
def lamella(k,m,w,y0,y1,z,n,cols,t=.05): # stripes, upright
    [k.add(box(w/n-.012,y1-y0,t,.012),WOOD,cols[i%len(cols)],m@M((-w/2+w/n*(i+.5),(y0+y1)/2,z)),var=.03) for i in range(n)]
def club(seed=5):
    k=Kit(); X,Z=5.9,3.4; F0=.42; H=3.0; Y=F0+H; wm=walls(X,Z); D=2.5 # the verandah before it
    k.add(box(2*X+.5,1.0,2*Z+D+.5,.05),STONE,'#d9c6a4',M((0,-.10,D/2)),var=.04); [k.add(box(7.2-1.0*i,.16,.42,.03),STONE,'#e4d3b3',M((0,.34-.15*i,Z+D+.42+.34*i)),var=.04) for i in range(2)]
    # three great doors in front, two folded open: one looks in on boards and a boat
    k.add(box(2*X-.12,H-.1,.05,.01),PLAIN,'#6d7f80',M((0,F0+H/2,-Z+.12)),var=0); k.add(box(2*X-.1,.05,2*Z-.1,.01),WOOD,'#b48e62',M((0,F0+.02,0)),var=0)
    for f in (1,3): weather(k,wm[f],2*Z,F0,Y,WHITE,seed+f*9); k.add(box(2*Z-.12,H,.05,.01),PLAIN,'#82928f',wm[f]@M((0,F0+H/2,-.11)),var=0)
    weather(k,wm[2],2*X,F0,Y,WHITE,seed+20); B=(-X,-2.05,2.05,X); dh=2.45
    for a,b in ((-X,-X+.75),(-1.55,-1.0+.0),(1.0,1.55),(X-.75,X)): k.add(box(b-a,H,.16,.03),WOOD,WHITE,M(((a+b)/2,F0+H/2,Z-.02)),var=.02)
    weather(k,wm[0],2*X,F0+dh,Y,WHITE,seed+33)
    for x0,x1,o in ((-X+.75,-1.55,1),(-1.0,1.0,0),(1.55,X-.75,1)):
        w=x1-x0; c=(x0+x1)/2; k.add(box(w+.24,.17,.22,.035),WOOD,TEAL,M((c,F0+dh+.05,Z+.03)),var=.02)
        if o: # leaves folded to both sides
            for s in (1,-1): m=M((c+s*w/2,F0,Z+.06),(0,s*.95,0)); lamella(k,m@M((-s*.42,0,0)),.86,.04,dh-.05,0,4,[TEAL]); [k.add(box(.86,.12,.05,.015),WOOD,WHITE,m@M((-s*.42,y,.045)),var=0) for y in (.25,dh-.3)]
        else: # the middle one is a door with panes, a step before it
            k.add(box(w-.06,dh-.04,.07,.02),WOOD,TEAL,M((c,F0+dh/2,Z-.04)),var=.03); [k.add(box(.72,1.15,.03,.012),GLASS,'#a9d6e2',M((c+s*.47,F0+1.55,Z+.01)),var=0) for s in (1,-1)]; [k.add(box(.72,.72,.03,.012),WOOD,'#3fb0ad',M((c+s*.47,F0+.55,Z+.01)),var=0) for s in (1,-1)]; k.add(ball(.05,7,5),TILE,GOLD,M((c+.08,F0+1.05,Z+.05)),var=0)
    for i in range(fine(6,3,2)): m=M((-X+1.35+.42*i,F0+.05,-Z+.55),(-.16,.0,.02*J(i))); board_(k,m,[RED,GOLD,WHITE,TEAL,'#f0815a',BLUE][i%6],[WHITE,RED,TEAL][i%3],2.35)
    q=Kit(); hull(q,3.6,.62,.55,RED,WHITE); k.put(q,M((3.0,F0+.42,-.6),(0,.25,0))); [k.add(box(.9,.16,.22,.03),WOOD,WET,M((3.0+s*.22,F0+.12,-.6+s*.9),(0,.25,0)),var=.04) for s in (1,-1)]
    # the verandah: slender posts, a striped valance, a floor of boards
    n=fine(26,13,8); [k.add(box((2*X+.2)/n-.02,.07,D-.02,.014),WOOD,BOARD,M((-X-.1+(2*X+.2)/n*(i+.5),F0+.05,Z+D/2+.02)),var=.12) for i in range(n)]
    for x in np.linspace(-X+.06,X-.06,6): k.add(box(.15,H-.36,.15,.03),WOOD,WHITE,M((x,F0+(H-.36)/2+.04,Z+D-.16)),var=0); [k.add(sweep([(x+s*.05,Y-.95,Z+D-.16),(x+s*.48,Y-.44,Z+D-.16)],.09,.09,.02,up=(0,0,1)),WOOD,TEAL,var=0) for s in (1,-1)] if K.LOD<2 else None
    m0=M((0,0,Z+D-.10)); lamella(k,m0,2*X+.2,Y-.52,Y-.24,0,fine(30,15,7),[RED,GOLD]); k.add(box(2*X+.36,.11,.20,.025),WOOD,WHITE,m0@M((0,Y-.19,0)),var=0)
    a=math.atan2(.62,D+.4); iron(k,plane((0,Y-.12,Z+D+.12),0,a),2*X+.7,math.hypot(D+.35,.68),[TIN[0],TIN[2]],seed+40,rows=2)
    # the roof: long, with a gable over the door, and a lookout on its back
    ri=1.75; T=Y+.10; pit=math.atan2(ri,Z+.35); S=math.hypot(ri,Z+.35)+.10; [iron(k,plane((0,T-.02,s*(Z+.38)),0 if s>0 else PI,pit),2*X+.9,S,['#d9604a','#cf553f'],seed+s*3+50,rows=3) for s in (1,-1)]; roll(k,[(-X-.48,T+ri+.03,0),(X+.48,T+ri+.03,0)],.11,'#c24a35')
    for s in (1,-1): m=wm[1 if s>0 else 3]; weather(k,m,2*Z,Y-.02,T+ri-.10,WHITE,seed+60+s,half=lambda y:max(0,(Z+.1)*(1-(y-T+.05)/ri)) if y>T-.05 else Z); [k.add(sweep([(s*(X+.44),T-.10,e*(Z+.42)),(s*(X+.44),T+ri,0)],.20,.09,.025,up=(s,0,0)),WOOD,WHITE,var=0) for e in (1,-1)]; k.add(lathe([(0,0),(.34,0),(.37,.03),(.37,.07),(.30,.09),(0,.07)],fine(20,12,8),(2,3)),TILE,GOLD,m@M((0,T+.62,.06),(HP,0,0)),var=0)
    G=2.0; gy=1.15; pg=math.atan2(gy,G); zf=Z+.62; [iron(k,plane((s*(G+.18),T+.62-.10,zf-1.55),s*HP,pg),3.3,(G+.20)/math.cos(pg),['#d9604a','#cf553f'],seed+70+s,rows=2) for s in (1,-1)]; roll(k,[(0,T+.62+gy+.04,zf-3.0),(0,T+.62+gy+.04,zf+.14)],.10,'#c24a35')
    weather(k,M((0,0,zf-.02)),2*G,T+.02,T+.62+gy-.06,WHITE,seed+80,half=lambda y:G if y<T+.62 else max(0,G*(1-(y-T-.62)/gy))); [k.add(sweep([(s*(G+.22),T+.44,zf+.10),(0,T+.62+gy-.06,zf+.10)],.20,.09,.025,up=(0,0,1)),WOOD,TEAL,var=0) for s in (1,-1)]
    m=M((0,T+.88,zf+.06)); k.add(slab([(-.42,.10),(-.38,-.18),(-.20,-.40),(0,-.52),(.20,-.40),(.38,-.18),(.42,.10),(.42,.38),(-.42,.38)],.08,.025),WOOD,GOLD,m,var=0); k.add(slab([(-.34,.09),(-.31,-.15),(-.16,-.33),(0,-.43),(.16,-.33),(.31,-.15),(.34,.09),(.34,.30),(-.34,.30)],.05,.012),WOOD,TEAL,m@M((0,0,.045)),var=0) # a shield; on it one wave
    P=[(-.27,-.10),(-.10,-.16),(.10,-.15),(.26,-.05),(.22,.10),(.10,.18),(-.04,.15),(-.10,.05),(0,.02),(.06,.07),(.10,-.02),(-.02,-.06),(-.14,-.03)]; k.add(slab(P,.04,.010),PLAIN,WHITE,m@M((0,.0,.08)),var=0)
    # the lookout
    LX,LZ=1.25,1.15; L0=T+ri-.75; q=M((-3.1,0,-.2)); k.add(box(2*LX,1.3,2*LZ,.04),WOOD,WHITE,q@M((0,L0+.45,0)),var=.02); [k.add(box(.14,1.1,.14,.03),WOOD,TEAL,q@M((sx*(LX-.05),L0+1.6,sz*(LZ-.05))),var=0) for sx in (1,-1) for sz in (1,-1)]
    for f,(w,z) in {0:(LX,LZ),1:(LZ,LX),2:(LX,LZ),3:(LZ,LX)}.items(): m=q@M((0,0,0),(0,f*HP,0)); k.add(box(2*w-.16,.86,.05,.012),GLASS,'#a9d6e2',m@M((0,L0+1.58,z-.06)),var=0); k.add(box(2*w+.10,.12,.14,.025),WOOD,TEAL,m@M((0,L0+1.12,z)),var=0); k.add(box(.07,.86,.07,.012),WOOD,WHITE,m@M((0,L0+1.58,z-.03)),var=0) if K.LOD<2 else None
    y=L0+2.12; k.add(lathe([(LX*1.41+.35,y-.02),(LX*1.41+.35,y+.08),(.10,y+.95),(0,y+.97)],4,(0,),PI/4,PI/4+TAU),TILE,'#d9604a',q,var=.03); k.add(tube([(-3.1,y+.9,-.2),(-3.1,y+2.6,-.2)],.045,fine(7,5,4)),WOOD,WHITE,var=0); k.add(ball(.09,8,5),TILE,GOLD,M((-3.1,y+2.65,-.2)),var=0)
    ring(k,M((-1.28,F0+1.55,Z+.17))); ring(k,M((1.28,F0+1.55,Z+.17))); k.add(box(1.9,.09,.42,.025),WOOD,BOARD,M((4.55,F0+.50,Z+.42)),var=.05); [k.add(box(.10,.46,.36,.02),WOOD,TEAL,M((4.55+s*.75,F0+.26,Z+.42)),var=0) for s in (1,-1)]
    return old(k,.5,.5)
def board_(k,m,col,stripe,h=2.3,w=.27): # a surfboard standing on its tail, its face to +z
    n=(17,11,7)[K.LOD]; P=[]
    for t in np.linspace(0,TAU,n+1)[:-1]: u=math.sin(t); P.append((math.cos(t)*w*(1-.22*u*u-.10*u)*(1.05 if u<0 else 1),h/2+u*h/2))
    k.add(slab(P,.075,.026,0),PLAIN,col,m,var=0); k.add(slab(P[::-1] if False else [(-x,y) for x,y in P],.03,.008),PLAIN,WHITE,m@M((0,0,-.045),(0,PI,0)),var=0)
    k.add(sweep([(0,.08,.040),(0,h-.10,.040)],.055,.012,.003,up=(0,0,1)),PLAIN,stripe,m,var=0)
    if K.LOD<2: k.add(slab([(-w*.86,h*.30),(w*.86,h*.34),(w*.86,h*.42),(-w*.86,h*.38)],.012,.003),PLAIN,stripe,m@M((0,0,.040)),var=0); k.add(slab([(-.02,0),(.09,.02),(.03,.20),(-.02,.24)],.02,.005),PLAIN,DARK,m@M((0,.10,-.06),(0,HP,0)),var=0)
def boarda(): k=Kit(); board_(k,M((0,-.28,0),(-.10,0,.05)),RED,WHITE,2.45); return k
def boardb(): k=Kit(); board_(k,M((0,-.28,0),(-.08,0,-.06)),GOLD,TEAL,2.25,.28); return k
def boardc(): k=Kit(); board_(k,M((0,-.28,0),(-.12,0,.03)),'#7cc7d6',RED,2.6,.26); return k
def hull(k,l,b,h,col,trim): # an open boat along z, its keel at 0, bow at +z
    n=fine(13,8,5); S=[]
    for t in np.linspace(0,1,n): z=(t-.5)*l; w=b*(1-abs(2*t-1)**2.6*(.96 if t>.5 else .42)); y=h+.24*max(0,2*t-1)**2; r=.16*max(0,2*t-1)**2.4; S.append((z,max(w,.03),y,r))
    q=5; pt=lambda i,j,o:(S[i][0],0,0)
    ring_s=lambda s,o:[((s[1]-o)*math.sin(a)*(1 if True else 1),s[3]+o+(s[2]-s[3]-o*0)*(1-math.cos(a)) ,s[0]) for a in np.linspace(-HP,HP,q*2-1)]
    for o,rev,c in ((0,0,col),(.05,1,'#e8d9b8')):
        R_=[ring_s(s,o) for s in S]; L=[]
        for i in range(n-1):
            for j in range(q*2-2): P=[R_[i][j],R_[i][j+1],R_[i+1][j+1],R_[i+1][j]]; L.append((P if rev else P[::-1],0))
        k.add(hard([(P[::-1],e) for P,e in L]),PLAIN,c,var=0)
    for s_ in (1,-1): k.add(sweep([(s_*(s[1]-.01),s[2]+.01,s[0]) for s in S],.09,.07,.016,up=(0,1,0)),WOOD,trim,var=0)
    for t in (.30,.58): i=min(n-1,int(t*(n-1)+.5)); k.add(box(2*S[i][1]-.08,.05,.24,.012),WOOD,BOARD,M((0,S[i][2]-.16,S[i][0])),var=.04)
def boat(): # the club's surf boat on two rollers, oars in it
    k=Kit(); q=Kit(); hull(q,5.2,.82,.72,RED,WHITE); k.put(q,M((0,.24,0))); [k.add(lathe([(.0,-.7),(.13,-.7),(.13,.7),(0,.7)],fine(10,7,5)),WOOD,WET,M((0,.12,z),(0,0,HP)),var=.05) for z in (-1.3,1.1)]
    for s in (1,-1): k.add(tube([(s*.25,.93,-2.2),(s*.40,1.02,1.7)],.035,fine(6,4,3)),WOOD,BOARD,var=0); k.add(box(.17,.03,.75,.010),WOOD,GOLD,M((s*.24,.92,-2.45)),var=0)
    return k
def kiosk(seed=8):
    k=Kit(); X,Z=1.75,1.35; F0=.16; H=2.35; Y=F0+H; wm=walls(X,Z); k.add(box(2*X+.4,.5,2*Z+.4,.05),STONE,'#d9c6a4',M((0,-.09,0)),var=.04)
    for f in (1,2,3): lamella(k,wm[f],2*(X if f==2 else Z),F0,Y,0,fine(11,7,5),['#8fd3cf',WHITE])
    lamella(k,wm[0],2*X,F0,F0+1.02,0,fine(11,7,5),['#8fd3cf',WHITE]); [lamella(k,wm[0]@M((s*(X-.22),0,0)),.44,F0+1.02,Y,0,2,['#8fd3cf',WHITE]) for s in (1,-1)]; k.add(box(2*X,.28,.08,.02),WOOD,WHITE,wm[0]@M((0,Y-.14,0)),var=0)
    k.add(box(2*X-.2,H,.04,.01),PLAIN,'#5f7f80',M((0,F0+H/2,-.35)),var=0); k.add(box(2*X-.15,.04,2*Z-.2,.01),WOOD,BOARD,M((0,F0+1.0,0)),var=0); k.add(box(2*X-.62,.09,.62,.025),WOOD,BOARD,M((0,F0+1.05,Z+.16)),var=.05)
    [k.add(box(.15,H,.15,.03),WOOD,RED,M((sx*(X-.02),F0+H/2,sz*(Z-.02))),var=0) for sx in (1,-1) for sz in (1,-1)]
    for i in range(fine(6,4,0)): m=M((-1.05+i*.42,F0+1.10,Z+.10)); k.add(lathe([(.03,0),(.085,.19),(.085,.20),(0,.20)],fine(10,7),(1,)),TILE,'#e0a860',m,var=0); k.add(ball(.095,9,6),PLAIN,['#f8c8d4','#fff3dd','#8a5a3c','#bfe3c0','#f2bd35','#f59a8a'][i],m@M((0,.26,0)),var=0)
    for i in range(fine(8,5,0)): k.add(lathe([(.06,0),(.06,.20),(.03,.26),(.03,.30),(0,.30)],fine(8,5)),GLASS if i%2 else TILE,[RED,'#7cc7d6',GOLD,'#8cc98f'][i%4],M((-1.3+i*.36,F0+1.72,-.22)),var=0)
    k.add(box(2*X-.4,.05,.24,.012),WOOD,BOARD,M((0,F0+1.70,-.22)),var=0)
    n=fine(12,8,6); w=(2*X+.5)/n
    for i in range(n): x=-X-.25+w*i; c=[RED,WHITE][i%2]; a,b=(Y+.06,Z+.05),(Y-.42,Z+1.25); k.add(hard([([(x,b[0],b[1]),(x+w,b[0],b[1]),(x+w,a[0],a[1]),(x,a[0],a[1])],0),([(x+w,b[0]-.03,b[1]),(x,b[0]-.03,b[1]),(x,a[0]-.03,a[1]),(x+w,a[0]-.03,a[1])],0),([(x+w/2,b[0]-.24,b[1]+.01),(x+w,b[0]-.13,b[1]+.01),(x+w,b[0],b[1]),(x,b[0],b[1]),(x,b[0]-.13,b[1]+.01)],0),([(x,b[0]-.13,b[1]),(x,b[0],b[1]),(x+w,b[0],b[1]),(x+w,b[0]-.13,b[1]),(x+w/2,b[0]-.24,b[1])],0)]),PLAIN,c,var=0)
    [k.add(tube([(s*(X+.18),Y-.42,Z+1.20),(s*(X-.02),Y-1.15,Z+.04)],.03,fine(6,4,3)),PLAIN,IRON,var=0) for s in (1,-1)]
    k.add(box(2*X+.66,.05,2*Z+.56,.01),WOOD,'#e4d3b3',M((0,Y+.045,0)),var=0) # a ceiling: looked at from below, a roof painted on its outside only was open sky (2 Jan 2027)
    k.add(lathe([((X+.42)*1.18,Y+.02),((X+.42)*1.18,Y+.13),(.55,Y+.80),(.55,Y+.86),(0,Y+.88)],4,(0,),PI/4,PI/4+TAU),TILE,TEAL,M(s=(1.18,1,.94)),var=.03)
    m=M((0,Y+.80,0),(0,0,-.10)); k.add(lathe([(.05,0),(.36,.86),(.38,.88),(.38,.96),(0,.96)],fine(16,10,7),(1,2)),TILE,'#e0a860',m,var=0) # a great cone on the roof
    if K.LOD<2: [k.add(sweep([(math.cos(a+s*t*.9)*(.055+.31*t),.02+.84*t,math.sin(a+s*t*.9)*(.055+.31*t)) for t in np.linspace(0,1,6)],.028,.028,.005,up=(0,1,0)),PLAIN,'#bd8440',m,var=0) for a in np.linspace(0,TAU,7)[:-1] for s in (1,-1)]
    k.add(ball(.43,fine(16,10,7),fine(10,7,5)),PLAIN,'#f8c8d4',m@M((0,1.16,0)),var=0); k.add(ball(.32,fine(14,9,6),fine(9,6,4)),PLAIN,'#fff3dd',m@M((.04,1.60,.02)),var=0); k.add(ball(.10,9,6),TILE,RED,m@M((.05,1.95,.02)),var=0)
    return old(k,.4,.5)
def tower(): # the lifeguard's: a small house on four legs, stairs behind it, it looks over the water
    k=Kit(); h=2.05; X,Z=1.25,1.10
    for sx in (1,-1):
        for sz in (1,-1): k.add(sweep([(sx*(X+.34),-.5,sz*(Z+.34)),(sx*(X-.02),h,sz*(Z-.02))],.20,.20,.04,up=(0,0,1)),WOOD,WHITE,var=0)
    for s in (1,-1): [k.add(sweep([(e*(X+.24),.35,s*(Z+.25)),(-e*(X+.04),h-.25,s*(Z+.05))],.10,.08,.02,up=(0,0,1)),WOOD,GOLD,var=0) for e in ((1,-1) if K.LOD<2 else (1,))]; k.add(sweep([(s*(X+.24),.35,Z+.2),(s*(X+.04),h-.25,-Z)],.10,.08,.02,up=(1,0,0)),WOOD,GOLD,var=0)
    D=.75; k.add(box(2*X+2*D-.5,.12,2*Z+2*D-.2,.03),WOOD,BOARD,M((0,h,.15)),var=.05); n=fine(12,7,1); [k.add(box((2*X+2*D-.5)/n-.02,.05,2*Z+2*D-.2,.012),WOOD,BOARD,M((-(X+D-.25)+(2*X+2*D-.5)/n*(i+.5),h+.08,.15)),var=.13) for i in range(n)]
    F0=h+.10; H=1.95; Y=F0+H; wm=walls(X-.05,Z-.10); q=Kit()
    for f in range(4): w=2*(X-.05 if f%2==0 else Z-.10); lamella(q,wm[f],w,F0,F0+.92,0,fine(8,5,4),[RED] if f%2 else [RED]); q.add(box(w,.30,.09,.02),WOOD,RED,wm[f]@M((0,Y-.15,0)),var=0); q.add(box(w+.06,.10,.16,.025),WOOD,WHITE,wm[f]@M((0,F0+.96,.01)),var=0)
    for f in (0,1,3): w=2*(X-.05 if f%2==0 else Z-.10); q.add(box(w-.1,.72,.04,.01),GLASS,'#a9d6e2',wm[f]@M((0,F0+1.33,-.02)),var=0); q.add(box(.06,.72,.07,.012),WOOD,WHITE,wm[f]@M((0,F0+1.33,.01)),var=0)
    [q.add(box(.14,H,.14,.03),WOOD,WHITE,M((sx*(X-.05),F0+H/2,sz*(Z-.10))),var=0) for sx in (1,-1) for sz in (1,-1)]; q.add(box(2*X-.3,.68,.05,.01),PLAIN,'#4f6a70',wm[2]@M((0,F0+1.33,-.05)),var=0); k.put(q)
    k.add(box(2*X+.84,.05,2*X+.72,.01),WOOD,'#e4d3b3',M((0,Y+.03,0)),var=0) # its ceiling
    k.add(lathe([((X+.45)*1.41,Y),((X+.45)*1.41,Y+.10),(.12,Y+.82),(0,Y+.84)],4,(0,),PI/4,PI/4+TAU),TILE,GOLD,M(s=(1,1,.94)),var=.03); [k.add(box(2*X+.98,.16,.07,.02),WOOD,WHITE,M((0,Y+.02,0),(0,f*HP,0))@M((0,0,(X if f%2==0 else X)+(.40 if f%2 else .32))),var=0) for f in range(4)] if K.LOD<2 else None
    k.add(tube([(0,Y+.7,0),(0,Y+2.2,0)],.04,fine(7,5,4)),WOOD,WHITE,var=0); k.add(ball(.08,8,5),TILE,RED,M((0,Y+2.24,0)),var=0)
    # a rail on three sides, and the stairs to the back
    zf=Z+D-.05+.10; xr=X+D-.32; [rail_(k,a,b,F0) for a,b in (((-xr,zf),(xr,zf)),((xr,zf),(xr,-Z-.45)),((-xr,-Z-.45),(-xr,zf)))]
    n=8; [k.add(box(.95,.06,.30,.014),WOOD,BOARD,M((0,h+.02-(h/n)*(i+1),-Z-D-.12-.27*i)),var=.10) for i in range(n)]; [k.add(sweep([(s*.50,h+.02,-Z-D+.05),(s*.50,-.05,-Z-D-.12-.27*n)],.09,.20,.02,up=(1,0,0)),WOOD,WHITE,var=0) for s in (1,-1)]
    ring(k,M((xr+.07,F0+.45,.2),(0,HP,0))); board_(k,M((-X-.62,-.25,-.55),(-.05,-HP,.10)),GOLD,RED,2.7,.30)
    return k
def rail_(k,a,b,y,h=.92,col=WHITE):
    l=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(2,int(l/1.1)+1); [k.add(box(.08,h,.08,.016),WOOD,col,M((a[0]+(b[0]-a[0])*t,y+h/2,a[1]+(b[1]-a[1])*t)),var=0) for t in np.linspace(0,1,n)]; [k.add(sweep([(a[0],y+q,a[1]),(b[0],y+q,b[1])],.08,.06,.014,up=(0,1,0)),WOOD,c,var=0) for q,c in ((h,RED),(h*.52,col))]
def light(): # the lighthouse: white, one broad red band, a gallery one can stand on, a lamp behind glass
    k=Kit(); n=fine(22,13,8); H=10.6; r=lambda y:1.78-.70*(y/H)**.85; k.add(lathe([(2.35,-.6),(2.35,.22),(2.22,.34),(2.0,.36)],n,(1,)),STONE,'#d9c6a4',var=.03)
    prof=lambda a,b,m:[(r(y),y+.30) for y in np.linspace(a,b,m)]
    for a,b,c in ((0,3.1,WHITE),(3.1,5.5,RED),(5.5,8.0,WHITE),(8.0,H-.02,RED)): k.add(lathe(prof(a,b,fine(5,3,2)),n),PLASTER,c,var=0)
    for y in (3.1,5.5,8.0): k.add(lathe([(r(y)+.00,y+.22),(r(y)+.07,y+.26),(r(y)+.07,y+.35),(r(y)-.01,y+.39)],n,(1,)),STONE,'#efe3cb',var=0)
    Y=H+.28; k.add(lathe([(r(H),Y-.55),(1.72,Y-.06),(1.86,Y),(1.86,Y+.13),(1.78,Y+.17),(0,Y+.17)],n,(1,3)),STONE,'#efe3cb',var=0); m=fine(16,10,6)
    for i in range(m): a=TAU*i/m; k.add(box(.06,.86,.06,.012),PLAIN,WHITE,M((math.cos(a)*1.72,Y+.60,math.sin(a)*1.72)),var=0)
    for y,c in ((Y+1.02,RED),(Y+.62,WHITE)): k.add(lathe([(1.68,y-.035),(1.76,y-.035),(1.76,y+.035),(1.68,y+.035),(1.68,y-.035)],n),PLAIN,c,var=0)
    k.add(lathe([(.98,Y+.17),(.98,Y+.62),(1.05,Y+.66),(1.05,Y+.72),(.90,Y+.72)],n,(1,)),PLASTER,WHITE,var=0); g=10 if K.LOD<2 else 6; k.add(lathe([(.90,Y+.72),(.90,Y+2.02)],g),GLASS,'#ffe9a8',var=0); [k.add(box(.07,1.32,.07,.012),PLAIN,IRON,M((math.cos(a)*.92,Y+1.36,math.sin(a)*.92),(0,-a,0)),var=0) for a in np.linspace(0,TAU,g+1)[:-1]]
    k.add(lathe([(1.02,Y+2.00),(1.22,Y+2.02),(1.22,Y+2.12),(1.02,Y+2.42),(.62,Y+2.80),(.14,Y+3.02),(.14,Y+3.14),(0,Y+3.16)],n,(1,2)),TILE,RED,var=.02); k.add(ball(.17,10,7),TILE,GOLD,M((0,Y+3.28,0)),var=0); k.add(tube([(0,Y+3.3,0),(0,Y+4.0,0)],.022,5),PLAIN,IRON,var=0)
    # a door with a round head, two small windows on the way up
    m=M((0,.34,1.70)); k.add(slab([(-.62,0),(.62,0)]+[(math.cos(t)*.62,1.55+math.sin(t)*.62) for t in np.linspace(0,PI,9)],.34,.03),STONE,'#d9c6a4',m,var=.02); k.add(slab([(-.45,0),(.45,0)]+[(math.cos(t)*.45,1.52+math.sin(t)*.45) for t in np.linspace(0,PI,9)],.10,.02),WOOD,TEAL,m@M((0,.02,.17)),var=.03); k.add(ball(.05,7,5),TILE,GOLD,m@M((.28,.95,.25)),var=0); k.add(box(1.7,.18,.7,.04),STONE,'#d9c6a4',m@M((0,-.10,.42)),var=.03)
    if K.LOD<2:
        for y,a in ((4.2,.35),(6.9,-.3),(9.0,.15)): q=M((0,y+.3,0),(0,a,0))@M((0,0,r(y)+.0)); k.add(slab([(-.26,-.34),(.26,-.34)]+[(math.cos(t)*.26,.20+math.sin(t)*.26) for t in np.linspace(0,PI,7)],.12,.02),STONE,'#efe3cb',q,var=0); k.add(slab([(-.17,-.26),(.17,-.26)]+[(math.cos(t)*.17,.18+math.sin(t)*.17) for t in np.linspace(0,PI,7)],.05,.01),GLASS,'#8fbccb',q@M((0,0,.06)),var=0)
    return k
def umb(a,b,towel): # an umbrella a little tilted, a towel under it, a basket
    k=Kit(); n=10 if K.LOD<2 else 8; q=M((0,0,0),(.0,0,.13)); k.add(tube([(0,-.4,0),(0,2.36,0)],.035,fine(7,5,4)),WOOD,WHITE,q,var=0); R0=1.34
    for i in range(n):
        t0,t1=TAU*i/n,TAU*(i+1)/n; c=a if i%2 else b; p=lambda t,r,y:(math.cos(t)*r,y,math.sin(t)*r); tm=(t0+t1)/2; O=[([p(t1,R0,1.86),p(t0,R0,1.86),p(t0,R0*.6,2.17),p(t1,R0*.6,2.17)],0),([p(t1,R0*.6,2.17),p(t0,R0*.6,2.17),(0,2.33,0)],0)]; O+=[([p(t0,R0,1.86),p(t1,R0,1.86),p(t1,R0*.98,1.73),p(tm,R0*.99,1.66),p(t0,R0*.98,1.73)][::-1],0)]
        O+=[(P[::-1],0) for P,_ in O]; k.add(hard(O),PLAIN,c,q,var=0)
    k.add(ball(.06,8,5),TILE,GOLD,q@M((0,2.38,0)),var=0)
    m=M((-.35,.035,.35),(0,.25,0)); s=fine(7,5,3); [k.add(box(.78,.035,1.75/s-.004,.008),PLAIN,(WHITE if i%2 else towel),m@M((0,.012*math.sin(i*1.3),-.875+1.75/s*(i+.5))),var=.02) for i in range(s)]
    if K.LOD<2: k.add(box(.52,.32,.36,.05),PLAIN,TEAL if a!=TEAL else GOLD,M((.55,.15,-.10),(0,.4,0)),var=0); k.add(box(.55,.09,.39,.03),PLAIN,WHITE,M((.55,.35,-.10),(0,.4,0)),var=0); k.add(tube([(.55-.22,.40,-.02),(.55-.18,.56,-.04),(.55+.18,.56,-.18),(.55+.22,.40,-.2)],.02,5),PLAIN,WHITE,var=0)
    return k
def umba(): return umb(RED,WHITE,'#7cc7d6')
def umbb(): return umb(GOLD,'#fff3dd',RED)
def umbc(): return umb(TEAL,WHITE,GOLD)
def castle(): # of sand: a keep, four turrets, a wall, a flag of paper, a red bucket beside it
    k=Kit(); t=lambda x,z,r,h,q=0:(k.add(lathe([(r*1.25,-.12),(r*1.02,.04),(r*.94,h),(0,h)],fine(12,8,6)),STONE,SAND,M((x,0,z)),var=.03),[k.add(box(r*.42,.075,r*.42,.018),STONE,'#e2c993',M((x+math.cos(a)*r*.74,h+.03,z+math.sin(a)*r*.74),(0,-a,0)),var=.03) for a in np.linspace(0,TAU,7)[:-1]] if K.LOD<2 else 0)
    k.add(lathe([(1.02,-.10),(.86,.05),(.70,.07),(0,.08)],fine(16,10,7)),STONE,'#d9c08c',var=.03); t(0,0,.24,.62); [t(sx*.46,sz*.46,.155,.40) for sx in (1,-1) for sz in (1,-1)]
    for i in range(4): k.add(box(.72,.26,.13,.03),STONE,SAND,M((0,.13,0),(0,i*HP,0))@M((0,0,.46)),var=.03)
    k.add(slab([(-.09,0),(.09,0),(.09,.13),(0,.20),(-.09,.13)],.03,.008),PLAIN,'#a88a5a',M((0,.04,.53)),var=0); k.add(tube([(0,.6,0),(0,1.05,0)],.012,4),WOOD,BOARD,var=0); k.add(hard([([(0,1.04,0),(0,.86,0),(.24,.95,0)],0),([(.24,.95,0),(0,.86,0),(0,1.04,0)],0)]),PLAIN,RED,var=0)
    k.add(lathe([(0,.02),(.10,.02),(.145,.24),(.155,.25),(.155,.27),(.13,.27),(.09,.06),(0,.06)],fine(12,8,6),(2,3)),PLAIN,RED,M((.95,0,.35),(.0,0,.35)),var=0); return k
def rack(): # boards lying in a rack
    k=Kit(); [k.add(box(.12,2.0,.12,.025),WOOD,GREY,M((s*1.0,.75,z)),var=.05) for s in (1,-1) for z in (.36,-.30)]; [k.add(box(.09,.09,.80,.018),WOOD,GREY,M((s*1.0,y,.03)),var=.05) for s in (1,-1) for y in (.35,.85,1.35)]
    for i,(c,e) in enumerate(((TEAL,WHITE),(GOLD,RED),('#f0815a',WHITE))): board_(k,M((-1.2,.45+.5*i,.05),(HP,0,-HP))@M((0,0,0)),c,e,2.4) if False else board_(k,basis((-1.2,.46+.5*i,.05),(0,0,1),(1,0,0),(0,1,0)),c,e,2.4)
    return k
def shower(): # one rinses the sand off
    k=Kit(); k.add(box(1.5,.36,1.5,.05),STONE,'#d9c6a4',M((0,-.10,0)),var=.04); k.add(box(.20,2.25,.20,.04),WOOD,TEAL,M((0,1.12,-.30)),var=0); k.add(tube([(0,2.1,-.22),(0,2.32,-.10),(0,2.30,.22),(0,2.14,.28)],.032,fine(7,5,4)),PLAIN,'#b9bec4',var=0); k.add(lathe([(.03,.08),(.11,0),(0,-.01)],fine(10,7,5)),PLAIN,'#b9bec4',M((0,2.06,.28)),var=0); k.add(ball(.05,7,5),TILE,RED,M((0,1.10,-.17)),var=0); k.add(ball(.05,7,5),TILE,BLUE,M((0,.55,-.17)),var=0); return k
def table(): # for a picnic: two benches that belong to it
    k=Kit(); [k.add(box(1.85,.06,.17,.016),WOOD,BOARD,M((0,.76,-.36+.18*i)),var=.10) for i in range(5)]; [k.add(box(1.85,.06,.16,.016),WOOD,BOARD,M((0,.45,s*(.72+.17*i))),var=.10) for s in (1,-1) for i in range(2)]
    for x in (-.62,.62): [k.add(sweep([(x,-.06,s*.72),(x,.74,s*.24)],.10,.08,.02,up=(1,0,0)),WOOD,GREY,var=.03) for s in (1,-1)]; k.add(box(.09,.10,1.75,.02),WOOD,GREY,M((x+.001,.39,0)),var=.03)
    return k
def sign(): # one swims between the flags: the picture says it, no word
    k=Kit(); k.add(box(.12,2.15,.12,.025),WOOD,GREY,M((0,.92,0)),var=.04); k.add(box(1.05,.95,.07,.025),WOOD,WHITE,M((0,1.55,.08)),var=0); k.add(box(.93,.83,.03,.01),PLAIN,'#7cc7d6',M((0,1.55,.115)),var=0); k.add(box(.93,.24,.02,.004),PLAIN,SAND,M((0,1.255,.134)),var=0)
    for s in (1,-1): k.add(box(.03,.52,.02,.004),PLAIN,IRON,M((s*.32,1.58,.138)),var=0); k.add(box(.20,.10,.02,.003),PLAIN,RED,M((s*.32-.10+(.20 if s<0 else 0),1.79,.140)),var=0); k.add(box(.20,.10,.02,.003),PLAIN,GOLD,M((s*.32-.10+(.20 if s<0 else 0),1.69,.140)),var=0)
    k.add(ball(.065,10,6),PLAIN,'#a5693f',M((0,1.60,.135),s=(1,1,.3)),var=0); k.add(sweep([(-.17,1.47,.14),(-.08,1.51,.14),(0,1.48,.14),(.08,1.51,.14),(.17,1.47,.14)],.035,.014,.003,up=(0,0,1)),PLAIN,WHITE,var=0); return k
def sboard(): # beside the page of sand: driftwood posts, a dark blue field the page writes on, a stick and a bucket
    k=Kit(); [k.add(sweep([(s*.92,-.45,0),(s*.98,.7,.02*s),(s*.93,2.05+.12*s,0)],.17,.15,.05,up=(0,0,1)),WOOD,GREY,var=.05) for s in (1,-1)]; k.add(box(2.05,1.18,.09,.03),WOOD,GREY,M((0,1.42,.06)),var=.04); k.add(box(1.86,1.0,.03,.01),PLAIN,'#22506e',M((0,1.42,.115)),var=0)
    k.add(tube([(1.18,-.1,.18),(1.02,1.35,.10)],.028,fine(6,5,4)),WOOD,'#b99b74',var=.04); k.add(lathe([(0,.0),(.13,.0),(.18,.30),(.195,.31),(.195,.335),(.16,.335),(.12,.05),(0,.05)],fine(13,9,6),(2,3)),PLAIN,GOLD,M((-1.12,0,.28)),var=0); k.add(tube([(-1.30,.32,.28),(-1.26,.48,.28),(-1.12,.54,.28),(-.98,.48,.28),(-.94,.32,.28)],.014,4),PLAIN,WHITE,var=0); return k
def ball_():
    k=Kit(); n=6; r=.30; c=[RED,WHITE,BLUE,WHITE,GOLD,WHITE]; m=fine(7,5,4)
    for i in range(n): k.add(lathe([(math.sin(PI*j/m)*r if 0<j<m else 0,-math.cos(PI*j/m)*r) for j in range(m+1)],fine(3,2,1),(),TAU*i/n,TAU*(i+1)/n),PLAIN,c[i],M((0,.27,0),(.4,0,.3)),var=0)
    return k
def tuft(seed=3): # long pale grass of the dunes: thin, bent, in one bunch
    k=Kit(); n=fine(15,9,5); C=['#b9b56a','#a3aa5c','#cfc684','#8e9c54']
    for i in range(n):
        a=i*2.39996; r=.05+.16*R(i+seed); l=.75+.45*R(i*3+seed); b=.28+.30*R(i*5+seed); w=.045*(1.5 if K.LOD else 1); x,z=math.cos(a)*r,math.sin(a)*r; o=(math.cos(a),math.sin(a)); s=(-o[1]*w,o[0]*w); P=[(x+o[0]*b*t*t*l,l*t*(1-.18*t*t),z+o[1]*b*t*t*l) for t in (0,.55,1)]
        L=[([(P[0][0]+s[0],-.06,P[0][2]+s[1]),(P[0][0]-s[0],-.06,P[0][2]-s[1]),(P[1][0]-s[0]*.8,P[1][1],P[1][2]-s[1]*.8),(P[1][0]+s[0]*.8,P[1][1],P[1][2]+s[1]*.8)],0),([(P[1][0]+s[0]*.8,P[1][1],P[1][2]+s[1]*.8),(P[1][0]-s[0]*.8,P[1][1],P[1][2]-s[1]*.8),P[2]],0)]; k.add(hard(L+[(q[::-1],0) for q,_ in L]),LEAF,C[i%4],var=.05)
    return k
def pine(seed=2): # a Norfolk Island pine, as they stand along every old beach promenade in Sydney: straight, its branches in even storeys, each a full upturned frond
    k=Kit(); H=9.6; k.add(tube([(0,-.4,0),(.03,3.2,0),(0,H*.96,0)],.24,fine(8,6,4),.05),WOOD,'#8a7560',var=.04); C=['#3f8054','#4f9160','#37714d','#5fa06a']; tiers=fine(14,11,8)
    for t in range(tiers):
        f=t/(tiers-1); y=1.7+(H-2.2)*f; L=(2.45*(1-f)**.78+.34)*(1+.05*J(t+seed)); n=(8 if f<.45 else 7 if f<.8 else 5) if K.LOD<2 else 5
        for i in range(n):
            a=TAU*(i+.5*(t%2))/n+.12*J(t*7+i+seed); l=L*(1+.08*J(t*5+i)); c,s=math.cos(a),math.sin(a); w=(.23 if K.LOD<2 else .34)*l+.10; hi=.15*l+.10; m=basis((0,y,0),(-s,0,c),(0,1,0),(c,0,s)) # x across, y up, z out
            up=lambda z:.05*l-.10*l*math.sin(PI*z/l)+.30*l*(z/l)**3; A=[(z,up(z),q) for z,q in ((.06,.25),(.40*l,1.),(.74*l,.80))]; tip=(0,up(l)+.03,l)
            R_=[[(0,b+hi*q,z),(w*q,b-.02,z),(0,b-hi*.75*q,z),(-w*q,b-.02,z)] for z,b,q in A]; F=[]
            for g in range(2): F+=[([R_[g][e],R_[g][(e+1)%4],R_[g+1][(e+1)%4],R_[g+1][e]],0) for e in range(4)]
            F+=[([R_[2][e],R_[2][(e+1)%4],tip],0) for e in range(4)]; k.add(hard([(P[::-1],e) for P,e in F]),LEAF,C[(t*3+i)%4],m,var=.06)
    k.add(lathe([(.20,H-.9),(.24,H-.5),(0,H+.45)],fine(7,5,4)),LEAF,'#5fa06a',var=0); return k
BAY=4.0; PW=2.05 # one length of the pier along z, its boards' face at 0; what carries it goes down into the bed
def pbay():
    k=Kit(); n=fine(13,8,5); w=BAY/n
    for i in range(n): k.add(box(2*PW+.05*J(i),.10,w-.028,.018),WOOD,'#b9a386',M((.03*J(i+3),-.05,-BAY/2+w*(i+.5)),(0,.004*J(i+5),0)),var=.13)
    for s in (1,-1): k.add(box(.17,.17,BAY+.01,.03),WOOD,'#d9c9ac',M((s*(PW-.09),.075,0)),var=.02); k.add(box(.22,.30,BAY+.01,.03),WOOD,WET,M((s*(PW-.45),-.25,0)),var=.03)
    for s in (1,-1): k.add(sweep([(s*(PW-.30),-8.6,0),(s*(PW-.38),-.10,0)],.30,.30,.06,up=(0,0,1)),WOOD,'#7d6a55',var=.05); k.add(lathe([(.20,-.02),(.20,.10),(.0,.12)],fine(8,6,5)),PLAIN,'#5c5348',M((s*(PW-.30),-8.4,0)),var=0) if False else None
    k.add(box(2*PW-.2,.24,.26,.04),WOOD,WET,M((0,-.50,0)),var=.04); [k.add(sweep([(e*(PW-.40),-.75,.10*e),(-e*(PW-.34),-2.9,.10*e)],.13,.09,.02,up=(0,0,1)),WOOD,WET,var=.05) for e in ((1,-1) if K.LOD<2 else (1,))]; return k
HX,HZ=5.4,4.5
def phead(): # the pier's head: broad, a small roof with benches under it, bollards, a ladder, a step low over the water where boats come in
    k=Kit(); n=fine(26,14,7); w=2*HZ/n
    for i in range(n): k.add(box(2*HX+.05*J(i),.10,w-.028,.018),WOOD,'#b9a386',M((.03*J(i+3),-.05,-HZ+w*(i+.5))),var=.13)
    for s in (1,-1): k.add(box(.17,.17,2*HZ,.03),WOOD,'#d9c9ac',M((s*(HX-.09),.075,0)),var=.02); k.add(box(2*HX,.17,.17,.03),WOOD,'#d9c9ac',M((0,.075,HZ-.09)),var=.02) if s>0 else [k.add(box(HX-PW,.17,.17,.03),WOOD,'#d9c9ac',M((e*(HX+PW)/2,.075,-HZ+.09)),var=.02) for e in (1,-1)]
    for x in (-HX+.35,-1.8,1.8,HX-.35):
        k.add(box(.24,.30,2*HZ-.1,.03),WOOD,WET,M((x,-.25,0)),var=.03); [k.add(sweep([(x,-9.6,z),(x,-.10,z)],.32,.32,.06,up=(0,0,1)),WOOD,'#7d6a55',var=.05) for z in (-HZ+.5,0,HZ-.4)]
    # the roof on four posts, open all round
    X,Z,h=2.1,1.5,2.5; z0=-.3; [k.add(box(.16,h,.16,.03),WOOD,WHITE,M((sx*X,h/2,z0+sz*Z)),var=0) for sx in (1,-1) for sz in (1,-1)]; [k.add(box(2*X+.2,.16,.14,.025),WOOD,TEAL,M((0,h-.06,z0+s*Z)),var=0) for s in (1,-1)]; [k.add(box(.14,.16,2*Z+.2,.025),WOOD,TEAL,M((s*X,h-.06,z0)),var=0) for s in (1,-1)]
    ri=1.05; p=math.atan2(ri,Z+.45); [iron(k,plane((0,h+.04,z0+s*(Z+.45)),0 if s>0 else PI,p),2*X+.9,math.hypot(ri,Z+.45)+.06,['#d9604a','#cf553f'],9+s,rows=2) for s in (1,-1)]; roll(k,[(-X-.47,h+.06+ri,z0),(X+.47,h+.06+ri,z0)],.09,'#c24a35')
    for s in (1,-1): k.add(hard([(P if s>0 else P[::-1],0) for P in ([(s*(X+.05),h+.02,z0+Z),(s*(X+.05),h+.02,z0-Z),(s*(X+.05),h+ri-.02,z0)],)]+[(P[::-1] if s>0 else P,0) for P in ([(s*(X+.03),h+.02,z0+Z),(s*(X+.03),h+.02,z0-Z),(s*(X+.03),h+ri-.02,z0)],)]),WOOD,WHITE,var=0)
    [k.add(box(2.6,.08,.42,.02),WOOD,BOARD,M((0,.46,z0+s*.26)),var=.05) for s in (1,-1)]; k.add(box(2.6,.52,.07,.02),WOOD,TEAL,M((0,.80,z0)),var=.03); [k.add(box(.10,.44,.86,.02),WOOD,GREY,M((x,.22,z0)),var=0) for x in (-1.1,1.1)]
    for x,z in ((-HX+.45,HZ-.45),(HX-.45,HZ-.45),(-HX+.45,-1.2),(HX-.45,-1.2)): k.add(lathe([(.15,0),(.13,.30),(.19,.36),(.19,.44),(.10,.50),(0,.51)],fine(12,8,6),(2,3)),PLAIN,IRON,M((x,0,z)),var=0)
    coil(k,(-HX+1.0,.0,HZ-1.0),.26,3); coil(k,(HX-1.0,.0,-1.8),.22,3) if K.LOD<2 else None; ring(k,M((X+.12,1.25,z0-Z),(0,HP,0)))
    # the low step on the north side, and two ladders
    k.add(box(1.5,.10,4.2,.03),WOOD,'#a8927a',M((HX+.80,-1.45,0)),var=.05); [k.add(sweep([(HX+1.35,-9.6,z),(HX+1.35,-1.40,z)],.24,.24,.05,up=(0,0,1)),WOOD,'#7d6a55',var=.04) for z in (-1.8,1.8)]; [k.add(box(1.0,.09,.30,.02),WOOD,'#a8927a',M((HX+.42,-.36-.36*i,-1.2+.32*i)),var=.06) for i in range(3)]
    for x,z,q in ((-HX-.06,1.2,-HP),(1.6,HZ+.06,0)): m=M((x,0,z),(0,q,0)); [k.add(tube([(s*.24,.62,-.05),(s*.24,.60,.08),(s*.24,-3.4,.08)],.028,fine(6,4,3)),PLAIN,'#b9bec4',m,var=0) for s in (1,-1)]; [k.add(tube([(-.24,-.15-.32*i,.08),(.24,-.15-.32*i,.08)],.022,fine(5,4,3)),PLAIN,'#b9bec4',m,var=0) for i in range(10)]
    return k
def shack(seed=6): # a small fibro house on low stumps, wide open windows, a deck to the sea, a board against its wall
    k=Kit(); X,Z=3.1,2.3; F0=.55; H=2.35; Y=F0+H; wm=walls(X,Z); [stump(k,x,z,F0) for x in (-X+.3,0,X-.3) for z in (-Z+.3,Z-.3,Z+1.7)]; C='#a9d3cf'
    k.add(box(2*X+.1,.20,2*Z+.1,.03),WOOD,WHITE,M((0,F0,0)),var=0)
    for f in (1,2,3): weather(k,wm[f],2*(X if f==2 else Z),F0+.06,Y,C,seed+f*7)
    weather(k,wm[0],2*X,F0+.06,Y,C,seed); [k.add(box(.14,H,.14,.03),WOOD,WHITE,M((sx*(X-.01),F0+H/2,sz*(Z-.01))),var=0) for sx in (1,-1) for sz in (1,-1)]
    def win(m,w,h): k.add(box(w+.22,h+.22,.09,.02),WOOD,WHITE,m,var=0); k.add(box(w,h,.05,.01),GLASS,'#8fc3d2',m@M((0,0,.04)),var=0); [k.add(box(.05,h,.05,.01),WOOD,WHITE,m@M((x,0,.07)),var=0) for x in ((-w/6,w/6) if K.LOD<2 else ())]
    win(wm[0]@M((-1.55,F0+1.45,.04)),1.75,1.0); win(wm[1]@M((0,F0+1.45,.04)),1.5,.95); win(wm[3]@M((0,F0+1.45,.04)),1.5,.95); pdoor(k,wm[0]@M((.55,F0+.08,.02)),.92,1.95,'#f0815a',WHITE,seed); win(wm[0]@M((2.05,F0+1.45,.04)),.85,1.0)
    D=1.9; n=fine(20,11,6); w=(2*X)/n; [k.add(box(w-.02,.07,D,.014),WOOD,BOARD,M((-X+w*(i+.5),F0+.07,Z+D/2+.05)),var=.12) for i in range(n)]; k.add(box(2*X,.16,.08,.02),WOOD,WHITE,M((0,F0-.02,Z+D+.04)),var=0)
    for x in (-X+.08,-.55,1.6,X-.08): k.add(box(.12,H-.18,.12,.025),WOOD,WHITE,M((x,F0+(H-.18)/2+.1,Z+D-.08)),var=0)
    rail_(k,(-X+.08,Z+D-.08),(-.55,Z+D-.08),F0+.10,.80,WHITE); [k.add(box(1.6,.09,.32,.02),WOOD,BOARD,M((.52,F0-.12-.17*i,Z+D+.24+.28*i)),var=.06) for i in range(3)]
    a=math.atan2(.42,D+.5); iron(k,plane((0,Y-.10,Z+D+.28),0,a),2*X+.6,math.hypot(D+.35,.46),['#e9e4d8','#dcd5c4'],seed+30,rows=2)
    ri=1.15; T=Y+.08; p=math.atan2(ri,Z+.4); [iron(k,plane((0,T,s*(Z+.42)),0 if s>0 else PI,p),2*X+.8,math.hypot(ri,Z+.4)+.08,['#e9e4d8','#dcd5c4'],seed+s*3+40,rows=2) for s in (1,-1)]; roll(k,[(-X-.42,T+ri+.04,0),(X+.42,T+ri+.04,0)],.09,'#d3ccba')
    for s in (1,-1): weather(k,wm[1 if s>0 else 3],2*Z,Y-.02,T+ri-.08,C,seed+50+s,half=lambda y:Z if y<T else max(0,(Z+.1)*(1-(y-T)/ri))); [k.add(sweep([(s*(X+.38),T-.06,e*(Z+.44)),(s*(X+.38),T+ri+.02,0)],.18,.08,.02,up=(s,0,0)),WOOD,WHITE,var=0) for e in (1,-1)]
    board_(k,M((X-.75,F0+.08,Z+.20),(-.10,0,0)),'#f0815a',WHITE,2.05); k.add(sweep([(-2.7,F0+1.25,Z+.35),(-2.1,F0+.62,Z+.95),(-1.3,F0+.60,Z+1.25),(-.75,F0+1.15,Z+1.65)],.62,.05,.015,up=(0,1,0)),PLAIN,GOLD,var=0) if K.LOD<2 else None # a hammock between wall and post
    return old(k,.6,.6)
def pole(h=4.3):
    from race import flagpole; return flagpole(h)
NAMES='club kiosk tower light shack umba umbb umbc boarda boardb boardc castle boat rack shower table sign sboard ball tuft pine pbay phead pole'.split(); SOLID='club kiosk tower light shack boat rack table sboard phead castle'.split()
def shape_(name): return globals()['ball_' if name=='ball' else name]()
def made(name,l): K.lod(l); return build(shape_(name),cull=True,rays=32)
if __name__=='__main__': d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],K.LOD,len(d['P']),'points',len(d['F']),'triangles'); save(d,sys.argv[2])
