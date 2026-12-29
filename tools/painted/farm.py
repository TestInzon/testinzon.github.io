"""farm.py : what stands on the farm in Harvest, an Australian one, in the painted style (13pages/style-check.md; chunky.py, parts.py, iron.py are the village's workshop):
barn (a woolshed of weatherboards under corrugated iron, a lean-to with hay), pump (a wind pump's tower) and its wheel (turns, so a model of its own), silo, bale, scarecrow, fence, cart, gate, sunflower, pumpkin, trough.
python farm.py NAME OUT.json [LOD]"""
import rays; from iron import *; import chunky as K
TIN=['#bcc5c4','#c6cdca','#b4bfbf','#c4c5bb']; RUST=['#b9b2a6','#c08a63','#bcc5c4','#c6cdca','#b77a52']; RED=['#b4553d']; CREAM='#f6e6c6'; TIMBER='#94694a'; GREY='#9a8b7c'; HAY=['#e2b657','#d9a946','#ebc56b','#d09c3f']
fine=lambda a,b,c:(a,b,c)[K.LOD]
def straw(k,p,seed,n=7,l=.22,col=HAY,up=.5):
    for i in range(n): a=i*2.4+seed; d=unit((math.sin(a),up+.4*J(seed+i),math.cos(a))); s=np.cross(d,(0.3,.2,1)); s=unit(s)*.012; q=np.array(p,float); e=q+d*l*(.7+.6*R(seed+i*3)); k.add(hard([([q-s,q+s,e],0),([q+s,q-s,e],0)]),TILE,pick(col,seed+i),var=.1)
def bale(seed=1,r=.62,w=1.02): # round, wound, two strings; lies along x
    k=Kit(); n=fine(22,14,9); pr=[(0,-w/2-.015),(r*.35,-w/2+.012),(r*.40,-w/2-.012),(r*.72,-w/2+.01),(r*.78,-w/2-.008),(r*.97,-w/2+.03),(r,-w/2+.09),(r*1.012,-w*.2),(r*1.0,-w*.17),(r*1.015,0),(r*1.0,w*.17),(r*1.012,w*.2),(r,w/2-.09),(r*.97,w/2-.03),(r*.78,w/2+.008),(r*.72,w/2-.01),(r*.40,w/2+.012),(r*.35,w/2-.012),(0,w/2+.015)]
    if K.LOD: pr=[pr[i] for i in (0,5,6,9,12,13,18)]
    k.add(lathe(pr,n),TILE,'#dfb255',M((0,r-.03,0),(0,0,HP)),var=.02)
    if K.LOD<2: [k.add(tube([(x,r-.03+math.sin(a)*(r+.018),math.cos(a)*(r+.018)) for a in np.linspace(0,TAU,fine(19,12,8))],.013,5),PLAIN,'#c9573f',var=0) for x in (-w*.26,w*.26)]
    if K.LOD<1:
        for s in (1,-1): # wound ends
            P=[(s*(w/2+.014),r-.03+math.sin(a)*(.06+a*.0285)*r/.62,math.cos(a)*(.06+a*.0285)*r/.62) for a in np.linspace(0,TAU*2.9,46)]; k.add(tube(P,.016,4),TILE,'#c99538',var=0)
        for i in range(26): a=TAU*R(i+seed); x=(R(i*3+seed)-.5)*w; straw(k,(x,r-.03+math.sin(a)*r,math.cos(a)*r),i,2,.13,up=math.sin(a)*2)
    return k
def barn(seed=4):
    k=Kit(); X,Z=2.9,2.5; F0=.34; T=2.35; ri=1.55; wm=walls(X,Z); red=RED[0]; tr=CREAM; Y=F0+T; pit=math.atan2(ri,X+.0); g=lambda y:max(0,X*(1-(y-Y)/ri)) if y>Y else X
    dw,dh=1.02,1.95 # the great door leaves a gap in front that shows hay
    for x in np.linspace(-X+.2,X-.2,5):
        for z in (-Z+.15,0,Z-.15): stump(k,x,z,F0,TIMBER)
    k.add(box(2*X+.12,.20,2*Z+.12,.04),WOOD,TIMBER,M((0,F0+.02,0)),var=.04); k.add(box(2*X-.2,2.2,2*Z-1.9,.02),PLAIN,'#4a3730',M((0,F0+1.15,-.9)),var=0); [k.add(box(X-dw-.06,2.0,.05,.01),PLAIN,'#4a3730',M((s*(X+dw)/2,F0+1.05,Z-.12)),var=0) for s in (1,-1)]
    for f,w in ((1,2*Z),(3,2*Z)): weather(k,wm[f],w,F0+.10,Y,red,seed+f*9)
    weather(k,wm[2],2*X,F0+.10,Y+ri,red,seed+20,half=g)
    for s in (1,-1): m=wm[0]@M((s*(X+dw)/2,0,0)); weather(k,m,X-dw,F0+.10,F0+dh+.1,red,seed+30+s)
    weather(k,wm[0],2*X,F0+dh+.1,Y+ri,red,seed+40,half=g)
    for sx in (1,-1):
        for sz in (1,-1): k.add(sweep([(sx*(X+.02),F0+.08,sz*(Z+.02)),(sx*(X+.02),Y+.02,sz*(Z+.02))],.17,.17,.03,up=(0,0,1)),WOOD,tr,var=.03)
    fw=wm[0]; [k.add(box(.15,dh+.12,.16,.03),WOOD,tr,fw@M((s*(dw+.06),F0+dh/2+.08,.06)),var=.03) for s in (1,-1)]; k.add(box(4.5,.12,.13,.03),WOOD,'#5d5a58',fw@M((.55,F0+dh+.20,.13)),var=0)
    def leaf_(x): # a sliding door: boards, a frame and a cross
        q=Kit(); w=1.08; [q.add(box(.205,dh,.06,.016),WOOD,red,M((-w/2+.108+i*.216,dh/2,0)),var=.10) for i in range(5)]; [q.add(box(w+.02,.15,.06,.022),WOOD,tr,M((0,y,.05)),var=.03) for y in (.09,dh/2,dh-.08)]; [q.add(box(.14,dh,.055,.02),WOOD,tr,M((s*(w/2-.06),dh/2,.045)),var=.03) for s in (1,-1)]
        for a,b in ((.16,dh/2-.07),(dh/2+.07,dh-.15)): q.add(sweep([(-w/2+.10,a,.05),(w/2-.10,b,.05)],.12,.05,.018),WOOD,tr,var=.03)
        [q.add(lathe([(.09,-.02),(.10,0),(.09,.02),(0,.02)],10,(0,1)),PLAIN,'#5d5a58',M((s*.36,dh+.13,.06),(HP,0,0)),var=0) for s in (1,-1)]; k.put(q,fw@M((x,F0+.10,.12)))
    leaf_(-.52); leaf_(1.72)
    # hay in the doorway and a lamp's warmth
    k.put(bale(3),M((.52,F0+.12,Z-.85),(0,.35,0),.86)); k.put(bale(5),M((-.35,F0+.12,Z-1.05),(0,-.3,0),.7))
    # loft: a small door, a beam with a hook
    ly=Y+.52; k.add(box(.82,.86,.07,.02),WOOD,'#7e3e30',fw@M((0,ly,.06)),var=.03); [k.add(box(w,h,.09,.022),WOOD,tr,fw@M((x,y,.08)),var=.03) for w,h,x,y in ((1.0,.12,0,ly+.45),(1.0,.12,0,ly-.45),(.12,.86,-.44,ly),(.12,.86,.44,ly))]; k.add(sweep([(-.36,ly-.36,Z+.12),(.36,ly+.36,Z+.12)],.10,.05,.018),WOOD,tr,var=.03); k.add(sweep([(0,Y+ri-.30,Z-.3),(0,Y+ri-.30,Z+.92)],.13,.15,.03),WOOD,TIMBER,var=.03)
    k.add(tube([(0,Y+ri-.38,Z+.78),(0,Y+ri-.72,Z+.78)],.016,5),PLAIN,'#6b5a4a',var=0); k.add(tube([(0+.075*math.sin(a),Y+ri-.80+.075*math.cos(a),Z+.78) for a in np.linspace(0,TAU*.78,9)],.02,5),PLAIN,'#5d5a58',var=0)
    # roof: two slopes of old iron, a lean-to on the left with hay beneath
    S=math.hypot(X,ri)+.42; ov=.42; n_=lambda s:(s*(X+math.cos(pit)*.34),Y-math.sin(pit)*.34+.10,0); [iron(k,plane(n_(s),s*HP,pit),2*Z+2*ov,S,RUST,seed+s*3+9,rows=3) for s in (1,-1)]; roll(k,[(0,Y+ri+.17,-Z-ov-.04),(0,Y+ri+.17,Z+ov+.04)],.10,TIN[2])
    for sz in (1,-1): [k.add(sweep([(s*(X+.36),Y-.22,sz*(Z+ov-.04)),(0,Y+ri+.06,sz*(Z+ov-.04))],.17,.08,.024,up=(0,0,1)),WOOD,tr,var=.03) for s in (1,-1)]
    lx=1.75; y0,y1=F0+1.42,F0+2.12; a=math.atan2(y1-y0,lx); iron(k,plane((-X-lx,y0+.14,0),-HP,a),2*Z+.3,math.hypot(lx,y1-y0)+.02,TIN,seed+60,rows=1); k.add(sweep([(-X-lx+.14,y0,-Z),(-X-lx+.14,y0,Z)],.14,.15,.03),WOOD,TIMBER,var=.04)
    for z in (-Z+.1,0,Z-.1): k.add(sweep([(-X-lx+.14,-.1,z),(-X-lx+.14,y0,z)],.16,.16,.035,up=(0,0,1)),WOOD,TIMBER,var=.08); k.add(sweep([(-X-lx+.14,y0-.42,z),(-X-lx+.14+.34,y0-.02,z)],.09,.09,.02,up=(0,0,1)),WOOD,TIMBER,var=.05)
    for i,(x,y,z,q) in enumerate(((-X-.75,0,1.45,.08),(-X-.75,0,.30,-.05),(-X-.72,0,-.85,.04),(-X-.74,1.02,.86,.02))): k.put(bale(i+7),M((x,y,z),(0,HP+q,0),.92)) if y0>y+1.0 or y==0 else None
    # ventilators on the ridge
    for z in (-1.3,1.1): k.add(lathe([(.16,0),(.16,.20),(.27,.24),(.29,.40),(.24,.44),(.14,.52),(0,.56)],fine(14,10,6),(2,3)),TILE,TIN[1],M((0,Y+ri+.14,z)),var=.03)
    # windows at the sides, a ramp of boards to the door, grass
    [sash(k,wm[1]@M((x,F0+1.28,.05)),.62,.72,tr,tr,2,2,seed=x) for x in (-1.2,.15,1.5)]; [k.add(box(2.1,.07,.24,.02),WOOD,TIMBER,M((.45,F0+.05-.052*j,Z+.18+.235*j),(.22,0,0)),var=.12) for j in range(6)]
    [tuft(k,x,z,seed+x,fine(9,6,3),.5,('#d9b768','#c9a552','#a9a860')) for x,z in ((3.2,2.7),(3.3,.4),(3.2,-2.2),(-1.6,2.85),(-4.9,2.6),(-4.95,-2.4),(1.2,-2.8))]
    return old(k,.5,.9)
def pump(h=6.4,b=1.05,seed=2): # the tower: four legs of angle iron, girts and crosses, a ladder, a platform, a small tank and trough at its foot
    k=Kit(); top=.16; st='#a9b2b3'; W=lambda y:b+(top-b)*y/h; L=[(1,1),(-1,1),(-1,-1),(1,-1)]
    for sx,sz in L: k.add(sweep([(sx*b,-.2,sz*b),(sx*top,h,sz*top)],.085,.085,.018,up=(0,0,1)),PLAIN,st,var=.04); k.add(box(.30,.22,.30,.05),STONE,'#c5b9a8',M((sx*b,.02,sz*b)),var=.06)
    Y=[.9,2.0,3.05,4.05,5.0,5.8]
    for i,y in enumerate(Y):
        w=W(y); 
        for a in range(4): p,q=L[a],L[(a+1)%4]; k.add(sweep([(p[0]*w,y,p[1]*w),(q[0]*w,y,q[1]*w)],.055,.055,.012),PLAIN,st,var=.05)
        if i and K.LOD<2:
            v=W(Y[i-1])
            for a in range(4): p,q=L[a],L[(a+1)%4]; k.add(tube([(p[0]*v,Y[i-1],p[1]*v),(q[0]*w,y,q[1]*w)],.016,4),PLAIN,'#8f999b',var=.03); k.add(tube([(q[0]*v,Y[i-1],q[1]*v),(p[0]*w,y,p[1]*w)],.016,4),PLAIN,'#8f999b',var=.03)
    [k.add(box(1.0,.05,.17,.014),WOOD,TIMBER,M((0,5.04,-.42+j*.21)),var=.12) for j in range(5)]
    for i in range(fine(15,9,0)): y=.3+i*4.7/fine(15,9,1); z=W(y)+.05; k.add(tube([(-.16,y,z),(.16,y,z)],.018,5),PLAIN,'#8f999b',var=0)
    if K.LOD<2: [k.add(sweep([(s*.17,.0,W(0)+.05),(s*.17,5.05,W(5.05)+.05)],.035,.035,.008,up=(0,0,1)),PLAIN,'#8f999b',var=0) for s in (1,-1)]
    k.add(tube([(0,.1,0),(0,h+.05,0)],.028,6),PLAIN,'#8f999b',var=0); k.add(lathe([(.10,0),(.14,.04),(.14,.24),(.08,.32),(0,.33)],10,(1,3)),PLAIN,'#8b3d33',M((0,h,0)),var=0)
    tank(k,M((1.95,0,-.35)),.78,1.35,.55,['#b6c1c0','#c3cbc8'],TIMBER); hose(k,[(0,.5,0),(.5,.5,-.1),(.9,1.1,-.25),(1.2,2.15,-.35),(1.6,2.2,-.35)],'#9fabaa')
    tr=Kit(); tr.add(box(1.7,.12,.62,.03),STONE,'#c5b9a8',M((0,.14,0)),var=0); [tr.add(box(*s,.03),STONE,'#c5b9a8',M(p),var=.05) for s,p in (((1.7,.36,.10),(0,.30,.28)),((1.7,.36,.10),(0,.30,-.28)),((.10,.36,.6),(.82,.30,0)),((.10,.36,.6),(-.82,.30,0)))]; tr.add(box(1.56,.02,.48,.004),GLASS,'#7fc0cf',M((0,.40,0)),var=0); k.put(tr,M((1.95,0,1.25),(0,.1,0)))
    [tuft(k,x,z,seed+x,fine(8,5,3),.45,('#d9b768','#c9a552','#a9a860')) for x,z in ((2.95,.6),(1.15,1.9),(-1.2,-1.2),(2.9,-1.1))]
    return k
def wheel(n=18,r=1.32): # turns about z; its hub at 0. The tail belongs to it, but only looks round slowly: it is `tail`
    k=Kit(); 
    for i in range(n): a=i*TAU/n; m=M((0,0,.0),(0,0,a)); q=.42; P=[(-.075,r*.40),(.075,r*.40),(.155,r),(-.155,r)]; f=.38; V=[(x*math.cos(f),y,x*math.sin(f)+.05*(1-(x/.155)**2)) for x,y in P]; mid0=(0,r*.40,.05); mid1=(0,r,.055); k.add(hard([([V[0],mid0,mid1,V[3]],0),([mid0,V[1],V[2],mid1],0),([V[3],mid1,mid0,V[0]],0),([mid1,V[2],V[1],mid0],0)]),TILE,'#c9d0cd' if i%6 else '#b5493a',m,var=.06)
    for R_,t in ((r*.46,.018),(r*.86,.018)): k.add(tube([(math.cos(a)*R_,math.sin(a)*R_,-.03) for a in np.linspace(0,TAU,fine(37,19,13))],t,4),PLAIN,'#8f999b',var=0)
    for i in range(6): a=i*TAU/6+.17; k.add(tube([(0,0,-.05),(math.cos(a)*r*.86,math.sin(a)*r*.86,-.03)],.018,4),PLAIN,'#8f999b',var=0)
    k.add(lathe([(.0,-.16),(.10,-.15),(.12,-.08),(.12,.10),(.07,.15),(0,.16)],10,(1,3)),PLAIN,'#8b3d33',M((0,0,0),(HP,0,0)),var=0); return k
def tail(): # behind the wheel: an arm and a fin, painted
    k=Kit(); k.add(sweep([(0,0,-.05),(0,.02,-1.35)],.06,.06,.014),PLAIN,'#8f999b',var=0); P=[(-.95,-.12),(-1.95,-.46),(-2.12,-.10),(-2.12,.30),(-1.95,.56),(-.95,.16)]
    for s in (1,-1): k.add(slab([(s*z,y) for z,y in (P if s>0 else P[::-1])],.022,.012),PLAIN,CREAM,M((s*.012,0,0),(0,HP*s,0)),var=0); Q=[(-1.35,-.20),(-1.62,-.29),(-1.62,.43),(-1.35,.32)]; k.add(slab([(s*z,y) for z,y in (Q if s>0 else Q[::-1])],.012,.004),PLAIN,'#b5493a',M((s*.036,0,0),(0,HP*s,0)),var=0)
    k.add(tube([(0,0,.10),(0,0,.42)],.05,8),PLAIN,'#8f999b',var=0); return k
def silo(seed=3,r=1.35,h=3.1):
    k=Kit(); s0=.72; [stump(k,math.cos(a)*r*.78,math.sin(a)*r*.78,s0,'#8f999b') for a in np.arange(6)*TAU/6]; p=[];e=[]; n=round(h/fine(.21,.42,1.0)); q=h/n
    p+=[(.16,s0-.34),(.20,s0-.30),(r-.03,s0+.02)]
    for i in range(n): p+=[(r-.014,s0+.04+i*q),(r+.034,s0+.04+(i+.3)*q),(r+.034,s0+.04+(i+.62)*q)]; e.append(3*i+4)
    p+=[(r-.014,s0+.04+h)]; k.add(lathe(p,fine(26,16,9),e),TILE,'#bfc8c6',var=0); k.add(lathe([(r+.10,s0+h-.02),(r+.12,s0+h+.05),(r*.55,s0+h+.62),(.20,s0+h+.92),(.20,s0+h+1.02),(.26,s0+h+1.04),(0,s0+h+1.16)],fine(26,16,9),(0,)),TILE,'#c08a63',var=0)
    for i in range(fine(12,8,0)): a=i*TAU/12; d=np.array([math.cos(a),0,math.sin(a)]); k.add(sweep([d*(r+.10)+(0,s0+h+.06,0),d*(r*.55)+(0,s0+h+.645,0),d*.22+(0,s0+h+.93,0)],.05,.04,.012,up=(0,1,0)),TILE,'#a97250',var=0) if K.LOD<1 or i%3==0 else None
    a0=.5; d=np.array([math.sin(a0),0,math.cos(a0)]); s=np.array([math.cos(a0),0,-math.sin(a0)]); 
    if K.LOD<2: [k.add(sweep([d*(r+.16)+s*u*.17+(0,.1,0),d*(r+.16)+s*u*.17+(0,s0+h+.25,0)],.04,.04,.01,up=d),PLAIN,'#8f999b',var=0) for u in (1,-1)]; [k.add(tube([d*(r+.16)-s*.17+(0,y,0),d*(r+.16)+s*.17+(0,y,0)],.017,5),PLAIN,'#8f999b',var=0) for y in np.arange(.3,s0+h+.2,fine(.27,.5,1))]
    k.add(lathe([(.30,0),(.32,.03),(.30,.07),(0,.08)],14,(1,)),PLAIN,'#b5493a',M((0,s0+1.1,0),(0,-.55,0))@M((0,0,r+.02),(HP,0,0)),var=0); [tuft(k,x,z,x,fine(8,5,3),.5,('#d9b768','#c9a552','#a9a860')) for x,z in ((1.4,1.0),(-1.3,1.1),(-1.0,-1.3))]; return k
def scarecrow():
    k=Kit(); k.add(sweep([(0,-.2,0),(.01,1.30,0)],.10,.10,.022,up=(0,0,1)),WOOD,TIMBER,var=.05); k.add(sweep([(-.74,1.02,0),(.0,1.05,.01),(.74,1.09,0)],.075,.075,.018),WOOD,TIMBER,var=.05); sh='#4f7fae'
    k.add(lathe([(.17,.42),(.25,.47),(.235,.70),(.225,.92),(.19,1.05),(.09,1.13),(0,1.13)],fine(12,8,6),(0,)),PLASTER,sh,M((0,0,0),(0,0,0),(1,1,.72)),var=.03)
    for s in (1,-1): k.add(sweep([(s*.12,1.02,0),(s*.40,1.05+s*.02,0),(s*.62,1.02+s*.03,.0)],.17,.17,.05,up=(0,0,1)),PLASTER,sh,var=.05); straw(k,(s*.64,1.02+s*.03,0),s*3+5,fine(14,8,4),.22,up=-.3); k.add(box(.12,.13,.02,.01),PLASTER,'#e8b04a' if s>0 else '#c9573f',M((s*.10,.62 if s>0 else .84,.165),(-.05,0,s*.12)),var=0)
    straw(k,(0,.44,0),2,fine(22,12,6),.26,up=-.9); k.add(ball(1,fine(14,9,6),fine(9,6,4)),PLASTER,'#ecd3a0',M((0,1.34,.01),(0,0,0),(.225,.235,.215)),var=0); k.add(lathe([(.14,0),(.17,.02),(.17,.06),(.13,.08)],10,(0,2)),PLASTER,'#c9573f',M((0,1.08,0)),var=0)
    [k.add(ball(1,8,5),PLAIN,'#4a3730',M((s*.080,1.375,.205),(0,0,0),(.026,.032,.018)),var=0) for s in (1,-1)]; k.add(tube([(math.sin(a)*.10,1.335-math.cos(a)*.075,.225-abs(math.sin(a))*.012) for a in np.linspace(-1.05,1.05,8)],.011,5),PLAIN,'#7a4a34',var=0); [k.add(ball(1,7,4),PLAIN,'#ec9a7a',M((s*.145,1.315,.175),(0,s*.6,0),(.036,.026,.012)),var=0) for s in (1,-1)]
    h=Kit(); h.add(lathe([(.0,-.012),(.40,-.03),(.43,.005),(.40,.02),(.235,.02),(.225,.03),(.215,.17),(.16,.235),(0,.215)],fine(20,12,8),(1,2)),TILE,'#c79a5b',var=0); h.add(lathe([(.232,.03),(.236,.035),(.232,.085),(.22,.09)],fine(20,12,8),(1,)),PLAIN,'#8b3d33',var=0); k.put(h,M((0,1.47,-.01),(-.10,0,.07))); [straw(k,(math.sin(a)*.21,1.45,math.cos(a)*.20),a*9,3,.12,up=-1.2) for a in np.arange(5)*TAU/5+.6]; return k
def fence(l=2.4): # one bay: a post at 0, three rough rails on to the next
    k=Kit(); k.add(sweep([(0,-.3,0),(.01,.55,.005),(0,1.12,0)],.17,.16,.04,up=(0,0,1)),WOOD,GREY,var=.05)
    for i,y in enumerate((.32,.64,.95)): k.add(sweep([(.0,y+.02*J(i),.02),(l*.5,y-.03+.03*R(i+3),.02),(l,y+.02*J(i),.02)],.075,.13,.030,up=(0,1,0)),WOOD,GREY,var=.10)
    return k
def cart(seed=2): # a flat waggon with sheaves; its shafts rest on the ground
    k=Kit(); [k.add(box(.235,.06,1.36,.018),WOOD,'#b07a4c',M((-1.05+i*.262,.78,0)),var=.12) for i in range(9)]; [k.add(sweep([(-1.2,.70,z),(1.2,.70,z)],.11,.13,.028),WOOD,'#8b3d33',var=0) for z in (-.5,.5)]; [k.add(box(2.42,.24,.07,.022),WOOD,'#8b3d33',M((0,.93,z)),var=.03) for z in (-.68,.68)]; [k.add(sweep([(x,.70,z),(x,1.16,z)],.07,.07,.018,up=(0,0,1)),WOOD,'#8b3d33',var=0) for x in (-1.1,0,1.1) for z in (-.74,.74)]
    k.add(tube([(.12,.52,-.86),(.12,.52,.86)],.05,7),PLAIN,'#5d5a58',var=0)
    for z in (-.86,.86):
        q=Kit(); r=.52; q.add(lathe([(r-.09,-.045),(r-.01,-.05),(r,-.04),(r,.04),(r-.01,.05),(r-.09,.045),(r-.09,-.045)],fine(22,14,9),(1,3)),WOOD,'#c98a4a',M((0,0,0),(HP,0,0)),var=0); q.add(lathe([(r+.002,-.035),(r+.018,-.03),(r+.018,.03),(r+.002,.035)],fine(22,14,9),(0,2)),PLAIN,'#5d5a58',M((0,0,0),(HP,0,0)),var=0); q.add(lathe([(0,-.10),(.075,-.09),(.095,-.05),(.095,.05),(.075,.09),(0,.10)],10,(1,3)),WOOD,'#8b3d33',M((0,0,0),(HP,0,0)),var=0); [q.add(sweep([(math.cos(a)*.07,math.sin(a)*.07,0),(math.cos(a)*(r-.06),math.sin(a)*(r-.06),0)],.06,.05,.014,up=(0,0,1)),WOOD,'#c98a4a',var=.05) for a in np.arange(fine(10,8,6))*TAU/fine(10,8,6)]; k.put(q,M((.12,.52,z)))
    [k.add(sweep([(1.15,.70,z),(1.9,.62,z*1.0),(2.75,.12,z*.9)],.075,.075,.02),WOOD,'#b07a4c',var=0) for z in (-.42,.42)]; k.add(sweep([(-1.0,.72,0),(-1.05,.02,0)],.08,.08,.02,up=(0,0,1)),WOOD,TIMBER,var=0)
    for i,(x,z,a) in enumerate(((-.8,.3,.1),(-.8,-.3,-.1),(-.25,.32,.2),(-.25,-.3,0),(.3,.28,-.1),(.3,-.32,.15),(.82,.05,.1),(-.5,.0,.3),(.05,.02,-.2))): y=.81+(.30 if i>6 and i!=6 else 0)+(.0 if i<7 else .02); sh(k,M((x,y,z),(.0,a*3,0)),i,.78,1) if i<7 else sh(k,M((x,1.27,z),(0,a,HP*.92)),i,.74,1)
    return k
def sh(k,m,seed,s=1.,light=0): # a sheaf, tied with red
    q=Kit(); n=fine(12,8,6); q.add(lathe([(0,0),(.30,.0),(.22,.24),(.145,.46),(.142,.54),(.20,.70),(.27,.86),(0,.80)],n),WOOD,'#d6a040',var=.05); q.add(lathe([(.15,.44),(.172,.46),(.172,.54),(.15,.56)],n,(1,)),PLAIN,'#c23a3a',var=0)
    N=fine(16 if light else 26,9,0)
    for i in range(N): a=i*2.4; r=.24*math.sqrt((i+.5)/N); d=unit((math.sin(a)*r*2.2,1,math.cos(a)*r*2.2)); p=np.array([math.sin(a)*r,.74,math.cos(a)*r]); u=unit(np.cross(d,(1,0,.1))); v=np.cross(u,d); q.add(lathe([(.014,0),(.036,.07),(.032,.15),(.006,.27)],4),TILE,pick(HAY,seed+i),basis(p,u,d,v),var=.10)
    k.put(q,m@M(s=(s,)*3))
def gate(w=2.6): # over the road where the field begins: two trunks, a beam, a sheaf hung in the middle, rails to both sides
    k=Kit(); [k.add(sweep([(s*w,-.4,0),(s*(w-.03),1.5,.03*s),(s*(w-.02),3.15,0)],.30,.30,.07,up=(0,0,1),),WOOD,GREY,var=.05) for s in (1,-1)]; k.add(sweep([(-w-.55,3.06,0),(0,3.20,0),(w+.55,3.06,0)],.26,.28,.06),WOOD,GREY,var=.03); [k.add(sweep([(s*(w-.05),2.40,0),(s*(w-.72),3.04,0)],.15,.15,.035,up=(0,0,1)),WOOD,GREY,var=.05) for s in (1,-1)]
    iron(k,plane((0,3.30,.48),0,.34),2*w+1.5,.56,RUST,5,rows=1); iron(k,plane((0,3.30,-.48),PI,.34),2*w+1.5,.56,RUST,8,rows=1); roll(k,[(-w-.78,3.53,0),(w+.78,3.53,0)],.075,TIN[2])
    [k.add(tube([(s*.13,3.06,0),(s*.13,2.66,0)],.016,5),PLAIN,'#5d5a58',var=0) for s in (1,-1)]; k.add(lathe([(.0,-.05),(.52,-.05),(.55,-.03),(.55,.03),(.52,.05),(0,.05)],fine(22,14,9),(1,3)),WOOD,'#f3e4c2',M((0,2.22,0),(HP,0,0)),var=0)
    for s in (1,-1): k.add(tube([(math.cos(a)*.525,2.22+math.sin(a)*.525,s*.05) for a in np.linspace(0,TAU,fine(25,15,10))],.022,5),WOOD,'#8b3d33',var=0); sh(k,M((0,1.80,s*.02),(0,0,0),(.88,.86,.24)),4+s,1.,1)
    for s in (1,-1): sh(k,M((s*(w+.42),0,.35)),6+s,1.05); sh(k,M((s*(w+.12),0,.62),(0,.4,0)),9+s,.92)
    return k
def sunflower(seed=1):
    if K.LOD==2: # far away: a stalk, a golden disc with a dark heart, two leaves
        k=Kit(); m=M((0,1.42,.09),(.38,0,0)); two=lambda P:[(P,0),(P[::-1],0)]; k.add(hard(two([(-.055,0,0),(.055,0,0),(.03,1.42,.05),(-.03,1.42,.05)])+two([(0,.5,0),(.22,.66,.12),(.36,.52,.2)])+two([(0,.7,0),(-.22,.86,-.1),(-.36,.70,-.16)])),TILE,'#6f9f3f',var=0); hx=lambda r,z:[(math.cos(i*TAU/6)*r,math.sin(i*TAU/6)*r,z) for i in range(6)]; k.add(hard([(hx(.30,0),0),(hx(.30,-.01)[::-1],0)]),TILE,'#f3b92c',m,var=0); k.add(hard([(hx(.15,.02),0)]),TILE,'#6a4028',m,var=0); return k
    k=Kit(); h=1.42; P=[(0,-.05,0),(.02,.6,.0),(.0,1.15,-.01),(.0,h,.07)]; k.add(tube(P,.026,5),TILE,'#6f9f3f',var=0); n=fine(16,11,8); m=M((0,h,.09),(.38,0,0))
    for j,(r,l) in enumerate(((.13,.19),(.12,.15))[:fine(2,1,1)]):
        for i in range(n): a=(i+.5*j)*TAU/n; c,s=math.cos(a),math.sin(a); p=lambda x,y,z:(c*x-s*y,s*x+c*y,z); w=.055; A,B,C_,D_,E_=p(r-.03,0,.015-.02*j),p(r+l*.45,w,.045),p(r+l,0,.02+.03*J(i)),p(r+l*.45,-w,.045),p(r+l*.45,0,.02); k.add(hard([([A,D_,E_],0),([D_,C_,E_],0),([C_,B,E_],0),([B,A,E_],0),([E_,D_,A],0),([E_,C_,D_],0),([E_,B,C_],0),([E_,A,B],0)][:fine(8,8,8)]),TILE,('#f6c12f','#eda828')[(i+j)%2],m,var=.06)
    k.add(lathe([(.155,-.02),(.16,.02),(.11,.045),(.06,.05),(0,.04)],fine(14,9,6),(1,)),TILE,'#6a4028',m@M((0,0,0),(HP,0,0)),var=0); k.add(lathe([(0,-.05),(.10,-.04),(.15,-.01)],fine(10,7,5)),TILE,'#5f8f3a',m@M((0,0,0),(HP,0,0)),var=0)
    for i in range(fine(5,4,2)): a=i*2.4+seed; y=.30+i*.19; l=.34-.03*i; d=np.array([math.sin(a),0,math.cos(a)]); s=np.array([d[2],0,-d[0]]); o=np.array([.01,y,0]); A=o; B=o+d*l*.55+s*.13+(0,.10,0); C_=o+d*l*1.1+(0,-.02,0); D_=o+d*l*.55-s*.13+(0,.10,0); E_=o+d*l*.55+(0,.05,0); k.add(hard([([A,D_,E_],0),([D_,C_,E_],0),([C_,B,E_],0),([B,A,E_],0),([E_,D_,A],0),([E_,C_,D_],0),([E_,B,C_],0),([E_,A,B],0)]),TILE,'#74a944',var=.08)
    return k
def pumpkin(seed=1):
    k=Kit(); n=fine(9,7,6); N=fine(6,3,1); r=.27
    V=[];F=[]; U=n*N; W=fine(8,5,4)
    for j in range(W+1):
        t=PI*j/W; 
        for i in range(U): a=i*TAU/U; rib=1-.13*(abs(math.cos(a*n/2))**6 if N>1 else 0); q=math.sin(t)**.85*r*rib; y=(-math.cos(t)*.78-.0)*r*(1 if t<HP else .92)+.03*0-(.05*math.exp(-(q/r/.25)**2) if t>HP else 0); V.append((math.sin(a)*q,y+r*.76,math.cos(a)*q))
    for j in range(W):
        for i in range(U): a,b=j*U+i,j*U+(i+1)%U; F+=[(a,b,b+U),(a,b+U,a+U)]
    k.add((np.array(V,float),np.array(F),np.zeros(len(F))),TILE,'#e8862c',var=0); k.add(sweep([(0,r*1.42,0),(.01,r*1.42+.07,0),(.05,r*1.42+.12,.02)],.055,.055,.014,up=(0,0,1)),WOOD,'#7a8a44',var=0)
    for i in range(fine(3,2,1)): a=i*2.1+.4; d=np.array([math.sin(a),0,math.cos(a)]); s=np.array([d[2],0,-d[0]]); o=d*.13+(0,.02,0); l=.30; Q=[o,o+d*l*.4-s*.17+(0,.13,0),o+d*l+(0,.07,0),o+d*l*.4+s*.17+(0,.13,0)]; c=o+d*l*.45+(0,.08,0); k.add(hard(sum([[([Q[j],Q[(j+1)%4],c],0),([c,Q[(j+1)%4],Q[j]],0)] for j in range(4)],[])),TILE,'#6fa241',var=.08)
    return k
def ear(k,p,d,l=.25,r=.034,seed=0,col='#eab84e'): # an ear of wheat: grains in rows, plaited, and its beard; it stands at p and looks along d
    d=unit(d); s=np.cross(d,(0.31,.2,.93)); s=unit(s); t=np.cross(d,s); m=basis(p,s,d,t)
    if K.LOD==0:
        V=[(0,0,0)];F=[];n=4; ys=[.05,.25,.45,.65,.84]
        for j,y in enumerate(ys): # each row a little cup: wide above, narrow below, turned half a step
            w=r*(.75+.5*math.sin(PI*min(1,(y+.18))))*(1.0 if y<.8 else .7)
            for q,h in ((.66,-.07),(1.16,.075)):
                for i in range(n): a=(i+.5*(j%2))*TAU/n; e=w*q*(1.12 if i%2 else .82); V.append((math.cos(a)*e,(y+h)*l,math.sin(a)*e*.8))
        V.append((0,1.02*l,0)); R_=len(ys)*2
        for i in range(n): F.append((0,1+i,1+(i+1)%n))
        for j in range(R_-1):
            for i in range(n): a,b=1+j*n+i,1+j*n+(i+1)%n; F+=[(a,a+n,b+n),(a,b+n,b)]
        F+=[(1+(R_-1)*n+i,len(V)-1,1+(R_-1)*n+(i+1)%n) for i in range(n)]
        C=np.array([hexc(col)*(1.14 if (((i-1)//n)%2) else .74) if i else hexc(col)*.7 for i in range(len(V))]); C[-1]=hexc(col)*1.1; k.add((np.array(V),np.array(F),np.zeros(len(F))),TILE,C,m,var=.10)
        for i in range(3): a=i*TAU/3+seed; q=np.array([math.cos(a),0,math.sin(a)]); b=np.array([0,l*.82,0])+q*r*.6; e=np.array([0,l*1.62,0])+q*l*.34; w=np.cross(q,(0,1,0))*.0055; k.add(hard([([b-w,b+w,e],0),([b+w,b-w,e],0)]),TILE,'#f6dc95',m,var=.05)
    elif K.LOD==1:
        n=4; V=[(0,0,0)]+[(math.cos(i*TAU/n)*r*w,y*l,math.sin(i*TAU/n)*r*w) for y,w in ((.2,1.25),(.72,1.15)) for i in range(n)]+[(0,1.12*l,0)]; F=[(0,1+i,1+(i+1)%n) for i in range(n)]+[f for i in range(n) for f in ((1+i,1+n+i,1+n+(i+1)%n),(1+i,1+n+(i+1)%n,1+(i+1)%n))]+[(1+n+i,9,1+n+(i+1)%n) for i in range(n)]; k.add((np.array(V),np.array(F),np.zeros(len(F))),TILE,col,m,var=.14); e=np.array([0,l*1.6,0]); k.add(hard([([(-.012,l*.8,0),(.012,l*.8,0),e],0),([(.012,l*.8,0),(-.012,l*.8,0),e],0)]),TILE,'#f6dc95',m,var=.05)
    else: k.add(hard([([(0,0,0),(r*1.7,l*.5,0),(0,l*1.3,0),(-r*1.7,l*.5,0)],0),([(0,0,0),(-r*1.7,l*.5,0),(0,l*1.3,0),(r*1.7,l*.5,0)],0)]),TILE,col,m,var=.14)
def sheaf(seed=5): # what twenty-five days bring: a full sheaf, tied with a red ribbon; no hollow, from no side and not from above
    k=Kit(); wy=.52; G=['#eab84e','#f0c462','#dfa63c','#f4cf74','#e6b045']; S=['#dcb764','#cda450','#e7c67a','#c79a44']
    k.add(lathe([(.235,-.03),(.150,.36),(.118,wy)],fine(12,9,6)),WOOD,'#c2923d',var=0); k.add(lathe([(.118,wy),(.16,.64),(.255,.80),(.20,.885),(0,.93)] if K.LOD==0 else [(.118,wy),(.27,.80),(.22,.95),(0,1.02)] if K.LOD==1 else [(.118,wy),(.38,.86),(.30,1.10),(0,1.22)],fine(12,9,7)),WOOD,fine('#a9742c','#c08a36','#e6b24a'),var=0) # the inside, dark straw
    n=fine(34,16,6) # the straw below: each a stalk of its own, long and short, standing out
    for i in range(n):
        a=i*2.39996+seed; q=.75+.35*R(i+seed); r0=(.255+.05*J(i*3+seed))*(1 if i%3 else .86); r1=.128*(1 if i%3 else .93); A=np.array([math.cos(a)*r0,-.02+.05*R(i*7),math.sin(a)*r0]); b=a+.10*J(i*5); B=np.array([math.cos(b)*r1,wy,math.sin(b)*r1]); mid=(A+B)/2*np.array([.88,1,.88]); w=fine(.024,.042,.075); c=pick(S,i*3+seed)
        s=np.array([-math.sin(a),0,math.cos(a)])*w; o=np.array([math.cos(a),0,math.sin(a)])*w*.55
        k.add(hard([([A+s,A+o,mid+o*.9,mid+s*.9],0),([A+o,A-s,mid-s*.9,mid+o*.9],0),([mid+s*.9,mid+o*.9,B+o*.6,B+s*.6],0),([mid+o*.9,mid-s*.9,B-s*.6,B+o*.6],0)] if K.LOD==0 else [([A+s,A-s,B-s*.6,B+s*.6][::-1],0)]),WOOD,c,var=.12)
    n=fine(55,28,9) # above: the ears close together like a full round loaf, upright in the middle, the outer ones leaning out and nodding
    for i in range(n):
        v=(i+.5)/n; q=v**.5; a=i*2.39996+seed*.7+.04*J(i*11); R0=fine(.37,.35,.33)*q; o=np.array([math.cos(a),0,math.sin(a)]); f=o*.11*q+np.array([0,wy+.05,0]); p=o*R0+np.array([0,.985-.21*q**2.4+.035*J(i*3+seed),0]); d=p-f; nod=unit(np.array([0,1.,0])*(1-.55*q**3)+o*(.10+.95*q**2.2)+.11*np.array([J(i),0,J(i*5)]))
        if K.LOD==0: k.add(tube([tuple(f),tuple(f+d*.55-o*.02),tuple(p)],.0085,3),WOOD,pick(S,i+seed),var=.1)
        elif K.LOD==1: s=unit(np.cross(d,(0,1,.01)))*.014; k.add(hard([([f-s,f+s,p+s,p-s],0),([f+s,f-s,p-s,p+s],0)]),WOOD,pick(S,i+seed),var=.1)
        ear(k,p-d*.03,nod,fine(.25,.27,.30)+.03*J(i*7),fine(.040,.056,.10),i,pick(G,i*3+seed))
    red='#c8372f'; k.add(lathe([(.128,wy-.052),(.150,wy-.040),(.156,wy),(.150,wy+.040),(.128,wy+.052)] if K.LOD<2 else [(.13,wy-.05),(.165,wy),(.13,wy+.05)],fine(18,10,6),(0,3) if K.LOD<2 else ()),PLASTER,red,var=0)
    if K.LOD<2: # the bow, on the side one stands at
        for s in (1,-1):
            k.add(sweep([(s*.010,wy,.168),(s*.075,wy+.062,.200),(s*.150,wy+.050,.190),(s*.158,wy-.002,.178),(s*.085,wy-.022,.186),(s*.010,wy,.176)] if K.LOD==0 else [(s*.01,wy,.17),(s*.15,wy+.055,.195),(s*.15,wy-.015,.18),(s*.01,wy,.17)],.058,.016,.004,up=(0,0,1)),PLASTER,red,var=.03)
            k.add(sweep([(s*.012,wy-.01,.176),(s*.050,wy-.10,.205),(s*.085,wy-.205,.215)],.050,.013,.004,up=(0,0,1)),PLASTER,'#b52f29',var=.03)
        k.add(ball(1,fine(9,6,5),fine(6,4,3)),PLASTER,'#d8463b',M((0,wy,.182),(0,0,0),(.032,.034,.022)),var=0)
    return k
def hen(col='#c9733a',dark='#8f4a26'): # round and busy; looks to +z, about 45 cm high
    k=Kit(); n=fine(12,8,6); m=fine(8,5,4)
    # body: an egg lying down, its breast forward and up, running out into the tail
    k.add(lathe([(0,-.20),(.07,-.185),(.125,-.12),(.150,-.02),(.145,.07),(.110,.15),(.055,.20),(0,.21)],n),PLASTER,col,M((0,.235,0),(HP-.30,0,0),(1,1,.95)),var=0)
    k.add(lathe([(.105,-.02),(.088,.06),(.066,.12),(.058,.17)],n),PLASTER,col,M((0,.30,.105),(.38,0,0)),var=0); k.add(ball(1,n,m),PLASTER,col,M((0,.465,.180),(0,0,0),(.066,.068,.070)),var=0)
    k.add(lathe([(.0,0),(.026,.004),(.0,.062)],fine(6,5,4)),PLAIN,'#f0b23c',M((0,.462,.238),(HP+.12,0,0),(1,1,.8)),var=0)
    if K.LOD<2: [k.add(ball(1,6,4),PLAIN,'#2f2420',M((s*.056,.482,.205),(0,0,0),(.012,.014,.013)),var=0) for s in (1,-1)]
    for i,(z,h,r) in enumerate(((.215,.030,.022),(.180,.046,.028),(.142,.034,.024))): k.add(ball(1,fine(7,5,4),fine(5,4,3)),PLAIN,'#d8392f',M((0,.530+h*.35,z),(0,0,0),(.013,h,r)),var=0)
    if K.LOD<2: k.add(ball(1,6,4),PLAIN,'#d8392f',M((0,.418,.243),(0,0,0),(.012,.026,.016)),var=0)
    # tail: five broad feathers in a fan; wings: a leaf shape on each side
    for i in range(fine(5,3,3)): a=(i-(fine(5,3,3)-1)/2)*fine(.30,.5,.5); F=[(-.02,0),(.02,0),(.048,.13),(.030,.215),(0,.235),(-.030,.215),(-.048,.13)]; m_=M((0,.290,-.150),(-.62,0,0))@M((0,0,0),(0,0,-a)); k.add(hard([([(x,y,.004) for x,y in F],0),([(x,y,-.004) for x,y in F[::-1]],0)]),TILE,dark if i%2 else col,m_,var=.05)
    for s in (1,-1): k.add(ball(1,fine(9,6,5),fine(6,4,3)),TILE,dark,M((s*.138,.262,-.030),(.35,s*.10,0),(.030,.078,.135)),var=0)
    for s in (1,-1): # legs
        k.add(tube([(s*.055,.13,.0),(s*.057,.012,.012)],.011,fine(5,4,3)),PLAIN,'#f0a83c',var=0)
        if K.LOD<2: [k.add(tube([(s*.057,.014,.010),(s*.057+math.sin(a)*.05,.006,.010+math.cos(a)*.055)],.008,3),PLAIN,'#f0a83c',var=0) for a in (-.55,0,.55)]
    return k
if __name__=='__main__':
    lod(int(sys.argv[3]) if len(sys.argv)>3 else 0); k=globals()[sys.argv[1]](); d=build(k,cull=True,rays=32); print(sys.argv[1],'LOD',K.LOD,'points',len(d['P']),'triangles',len(d['F'])); save(d,sys.argv[2])
