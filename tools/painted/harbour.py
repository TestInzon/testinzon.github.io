"""harbour.py : the small harbour on the village's river, in the painted style (13pages/style-check.md): the quay with its bollards, the boathouse, the signpost (its words are drawn by the page, in English or Korean),
crates and ropes, the lifebuoy, poles for flags. The owner, 30 Dec 2026: "Add more boats near the village square? As if going out exploring!"
All in the harbour's own metres: x along the quay, +z onto the land, 0 the boards of the quay (QUAY in tools/blender/places/square.py).   python harbour.py NAME OUT.json [LOD]"""
import rays; from iron import *; import chunky as K
from farm import TIN,TIMBER,CREAM,old,walls,stump
from race import flagpole
TEAL='#3f9a92'; RED='#c4493a'; BLUE='#3f86b5'; GOLD='#e8b13c'; ROPE='#d8bd8a'; IRON='#4c505c'; WET='#6f5a48'; BOARD='#bf9364'
fine=lambda a,b,c=None:(a,b,b if c is None else c)[K.LOD]
L=27.; D=2.6; BOLL=(-13.05,-9.5,-5.55,-1.85,1.85,5.55,9.5,13.05) # the boats lie between the bollards: BERTHS in square-water.js
def rope(k,P,r=.032,col=ROPE): k.add(tube(P,r,fine(6,4,3)),PLAIN,col,var=.03)
def coil(k,p,r=.21,n=3,s=1.):
    m=fine(30,18,10); k.add(tube([(p[0]+math.cos(a)*(r-.030*a/TAU),p[1]+.035+.050*a/TAU,p[2]+math.sin(a)*(r-.030*a/TAU)) for a in np.linspace(0,TAU*n,m)],.036*s,fine(6,4,3)),PLAIN,ROPE,var=.04)
def quay():
    k=Kit(); n=fine(72,36,36); w=L/n
    for i in range(n): x=-L/2+w*(i+.5); e=.05*J(i*3); k.add(box(w-.022,.11,D+.05*J(i),.022),WOOD,BOARD,M((x,-.055+.008*J(i+7),D/2+e*.5),(0,.006*J(i+2),0)),var=.16)
    k.add(box(L+.06,.24,.17,.035),WOOD,WET,M((0,-.20,.03)),var=.03); k.add(box(L+.02,.20,.15,.03),WOOD,WET,M((0,-.21,D-.10)),var=.03)
    for i,x in enumerate(np.linspace(-L/2+.35,L/2-.35,10)): # what carries it, down into the river
        for z,h in ((.24,3.3),(1.55,2.6)): k.add(sweep([(x,-h,z),(x+.02*J(i),-.10,z)],.25,.25,.05,up=(0,0,1)),WOOD,WET,var=.10)
        k.add(sweep([(x,-.75,.10),(x,-.30,1.7)],.11,.09,.02,up=(1,0,0)),WOOD,WET,var=.08)
    for i,x in enumerate(BOLL): # turned bollards with a rope round each
        k.add(lathe([(.115,-.05),(.115,.36),(.10,.40),(.17,.44),(.18,.50),(.15,.56),(0,.60)],fine(14,8,6),(2,3,5)),WOOD,'#8b5e3c',M((x,0,.30)),var=.05)
        for j in range(fine(3,1,1)): k.add(lathe([(.115,-.028),(.150,-.02),(.158,0),(.150,.02),(.115,.028)],fine(14,8,6)),PLAIN,ROPE,M((x,.15+.052*j,.30),(.05*J(i+j),0,.05*J(i+j+4))),var=.03)
        if K.LOD==0 and 0<i<7: coil(k,(x+.40,0,.50+.1*J(i)),.17,3)
    for i in range(7): # rolls of rope that keep the boats off the wood
        x=(BOLL[i]+BOLL[i+1])/2; k.add(lathe([(.03,-.34),(.085,-.29),(.10,-.12),(.10,.12),(.085,.29),(.03,.34)],fine(10,6,5),(1,3)),PLAIN,ROPE,M((x,-.42,-.12)),var=.04); rope(k,[(x,-.10,-.12),(x,.02,-.06),(x,.02,.10)],.022)
    return k
def boathouse(seed=6,X=2.35,Z=1.75):
    k=Kit(); F0=.12; T=2.25; ri=1.12; Y=F0+T; wm=walls(X,Z); g=lambda y:max(0,X*(1-(y-Y)/ri)) if y>Y else X; pit=math.atan2(ri,X)
    k.add(box(2*X+.3,.62,2*Z+.3,.05),STONE,'#c5b9a8',M((0,-.19,0)),var=.05)
    dw,dh=1.12,1.86 # the wide doorway: one looks in on boards, a boat on a rack, tins of paint
    k.add(box(2*X-.12,T-.1,.05,.01),PLAIN,'#4d5a5a',M((0,F0+T/2,-Z+.10)),var=0); k.add(box(2*X-.1,.05,2*Z-.1,.01),WOOD,'#9a7450',M((0,F0+.02,0)),var=0)
    for f in (1,3): weather(k,wm[f],2*Z,F0,Y,TEAL,seed+f*9); k.add(box(2*Z-.12,T,.05,.01),PLAIN,'#5d6a68',wm[f]@M((0,F0+T/2,-.10)),var=0)
    weather(k,wm[2],2*X,F0,Y+ri,TEAL,seed+20,half=g)
    for s in (1,-1): weather(k,wm[0]@M((s*(X+dw)/2,0,0)),X-dw,F0,F0+dh,TEAL,seed+30+s)
    weather(k,wm[0],2*X,F0+dh,Y+ri,TEAL,seed+40,half=g)
    for s in (1,-1): m=wm[0]@M((s*(X+dw)/2,0,-.12)); k.add(box(X-dw,dh,.04,.01),PLAIN,'#4d5a5a',m@M((0,F0+dh/2,0)),var=0)
    for sx in (1,-1):
        for sz in (1,-1): k.add(sweep([(sx*(X+.02),F0-.06,sz*(Z+.02)),(sx*(X+.02),Y+.02,sz*(Z+.02))],.18,.18,.035,up=(0,0,1)),WOOD,CREAM,var=.03)
    fw=wm[0]; [k.add(box(.17,dh+.10,.17,.035),WOOD,CREAM,fw@M((s*(dw+.05),F0+dh/2,.06)),var=.03) for s in (1,-1)]; k.add(box(2*dw+.44,.19,.19,.04),WOOD,CREAM,fw@M((0,F0+dh+.09,.07)),var=.03)
    for s in (1,-1): # two leaves, folded back against the wall, each with its cross
        q=Kit(); w=1.0; [q.add(box(.24,dh-.06,.06,.018),WOOD,RED,M((-w/2+.125+i*.25,dh/2,0)),var=.10) for i in range(4)]; [q.add(box(w,.14,.055,.02),WOOD,CREAM,M((0,y,.05)),var=.03) for y in (.16,dh-.18)]; q.add(sweep([(-w/2+.08,.25,.05),(w/2-.08,dh-.28,.05)],.11,.05,.018),WOOD,CREAM,var=.03); k.put(q,fw@M((s*(dw+.05+w/2+.06),F0,.17)))
    # roof
    S=math.hypot(X,ri)+.40; ov=.40; n_=lambda s:(s*(X+math.cos(pit)*.32),Y-math.sin(pit)*.32+.10,0); [iron(k,plane(n_(s),s*HP,pit),2*Z+2*ov,S,[TIN[0],TIN[2]],seed+s*3+9,rows=2) for s in (1,-1)]; roll(k,[(0,Y+ri+.17,-Z-ov-.04),(0,Y+ri+.17,Z+ov+.04)],.10,RED)
    for sz in (1,-1): [k.add(sweep([(s*(X+.34),Y-.18,sz*(Z+ov-.04)),(0,Y+ri+.07,sz*(Z+ov-.04))],.18,.08,.025,up=(0,0,1)),WOOD,CREAM,var=.03) for s in (1,-1)]
    # a round shield over the door: a small boat under sail, no word on it
    m=fw@M((0,Y+.42,.10),(HP,0,0)); k.add(lathe([(0,0),(.47,0),(.50,.03),(.50,.08),(.45,.11),(.40,.09),(0,.09)],fine(24,14,9),(2,3,4)),TILE,GOLD,m,var=0); k.add(lathe([(.39,.095),(0,.096)],fine(22,12,8)),PLAIN,'#bfe3ee',m,var=0)
    q=Kit(); q.add(slab([(-.24,-.10),(-.16,-.22),(.16,-.22),(.25,-.10)],.05,.014),PLAIN,'#8a4a34',var=0); q.add(slab([(.015,-.07),(.20,-.06),(.015,.27)],.04,.010),PLAIN,'#fff7e6',var=0); q.add(slab([(-.02,.20),(-.17,-.06),(-.02,-.07)],.04,.010),PLAIN,RED,var=0); k.put(q,fw@M((0,Y+.42,.20)))
    # inside: a rack with two pairs of oars, shelves with tins; outside: oars, a ring, a coil
    for i in range(2): k.add(box(1.9,.06,.30,.015),WOOD,'#c39a68',M((.1,F0+.85+.55*i,-Z+.32)),var=.05); [k.add(lathe([(.075,0),(.075,.17),(.082,.18),(0,.18)],fine(10,6,5),(1,)),TILE,pick([RED,GOLD,BLUE,CREAM],j+i*5),M((-.70+.27*j,F0+.88+.55*i,-Z+.32)),var=.05) for j in range(fine(7,4,3))]
    for s,z in ((1,.55),(1,.95)): oar(k,wm[1]@M((z-.75,F0+.12,.13),(0,0,.05*(1 if z>.7 else -1))))
    ring(k,wm[3]@M((.0,F0+1.35,.09)))
    return old(k,.4,.6)
def oar(k,m,h=2.05): k.add(tube([(0,.45,0),(0,h,0)],.030,fine(7,5,4)),WOOD,'#c39a68',m,var=.03); k.add(box(.17,.62,.035,.014),WOOD,CREAM,m@M((0,.31,0)),var=.02); k.add(box(.175,.13,.040,.012),WOOD,RED,m@M((0,.16,0)),var=0)
def ring(k,m,R_=.33,r=.080): # a lifebuoy, red and white, its line round it; it hangs flat on the wall behind it
    n=fine(24,16,12); a=np.arange(n+1)*TAU/n
    for i in range(4): t=[(math.sin(b)*R_,math.cos(b)*R_,0) for b in np.linspace(i*HP+PI/4,i*HP+PI/4+HP,max(4,n//4+1))]; k.add(tube(t,r,fine(8,6,5)),PLAIN,'#fbf5e8',m,var=0)
    for i in range(4): t=[(math.sin(b)*R_,math.cos(b)*R_,0) for b in np.linspace(i*HP-.24,i*HP+.24,3)]; k.add(tube(t,r+.009,fine(8,6,5)),PLAIN,RED,m,var=0)
    if K.LOD<1: [k.add(tube([(math.sin(i*HP+PI/4+u)*(R_+.10+.045*(1-(u/.62)**2)),math.cos(i*HP+PI/4+u)*(R_+.10+.045*(1-(u/.62)**2)),0) for u in np.linspace(-.62,.62,6)],.012,4),PLAIN,ROPE,m,var=0) for i in range(4)]
def buoy(): # the lifebuoy on its own post
    k=Kit(); k.add(sweep([(0,-.35,0),(0,1.72,0)],.16,.16,.03,up=(0,0,1)),WOOD,CREAM,var=.03); k.add(box(.26,.09,.26,.03),WOOD,RED,M((0,1.75,0)),var=0); k.add(box(.62,.12,.07,.02),WOOD,CREAM,M((0,1.50,.10)),var=.02); ring(k,M((0,1.17,.17))); return k
SIGNS=((2.42,.10),(1.96,-.06),(1.50,.05)) # the boards of the signpost: how high, how much each is turned. All point along the quay, down the river: every way out leads there first
def signpost():
    k=Kit(); k.add(sweep([(0,-.45,0),(.01,1.4,0),(0,2.82,0)],.20,.20,.04,up=(0,0,1)),WOOD,TIMBER,var=.04); k.add(lathe([(.17,2.80),(.17,2.86),(0,3.02)],4,(0,),PI/4,PI/4+TAU),WOOD,RED,var=0); [k.add(box(.44-.1*i,.16,.44-.1*i,.05),STONE,'#c5b9a8',M((0,-.04+.12*i,0),(0,.3*i,0)),var=.04) for i in range(2)]
    for i,(y,q) in enumerate(SIGNS): m=M((0,y,0),(0,q,.015*J(i+3))); w,h=1.72,.36; k.add(slab([(-.42,-h/2),(w-.62,-h/2),(w-.36,0),(w-.62,h/2),(-.42,h/2)],.07,.022),WOOD,(BLUE,GOLD,TEAL)[i],m@M((0,0,.14)),var=.02); k.add(slab([(-(w-.36),0),(-(w-.62),-h/2),(.42,-h/2),(.42,h/2),(-(w-.62),h/2)],.05,.014),WOOD,(BLUE,GOLD,TEAL)[i],m@M((0,0,.145),(0,PI,0)),var=.02)
    return k
def crate(k,m,w=.62,h=.42,d=.46,col='#c39a68'):
    q=Kit(); [q.add(box(w,h/3-.018,.035,.010),WOOD,col,M((0,h/6+h/3*j,s*(d/2))),var=.12) for j in range(3) for s in (1,-1)]; [q.add(box(.035,h/3-.018,d-.04,.010),WOOD,col,M((s*(w/2-.01),h/6+h/3*j,0)),var=.12) for j in range(3) for s in (1,-1)]; [q.add(box(.07,h+.03,.07,.014),WOOD,'#a67b4e',M((sx*(w/2-.03),h/2,sz*(d/2-.03))),var=.05) for sx in (1,-1) for sz in (1,-1)]; q.add(box(w-.06,.03,d-.06,.005),WOOD,'#7b5a3a',M((0,.06,0)),var=0); k.put(q,m)
class C_: iron=IRON
def bundle(): # crates, a barrel, a coil of rope, oars against them, a folded sail
    k=Kit(); crate(k,M((-.46,0,0),(0,.10,0))); crate(k,M((-.40,.44,-.02),(0,-.14,0)),.56,.38,.44); crate(k,M((.32,0,.06),(0,-.22,0)),.66,.36,.50); coil(k,(.32,.10,.06),.17,3); barrel(k,M((1.02,0,-.06)),C_,.29,.76); coil(k,(.98,0,.62),.22,4)
    k.add(lathe([(.0,-.52),(.10,-.50),(.13,-.30),(.12,0),(.14,.30),(.10,.50),(0,.52)],fine(10,7,5)),PLAIN,'#f3ead4',M((-.38,.93,0),(0,.1,HP)),var=.03); [k.add(lathe([(.135,-.02),(.150,0),(.135,.02)],fine(10,7,5)),PLAIN,RED,M((-.38+x,.93,0),(0,.1,HP)),var=0) for x in (-.24,.22)]
    return k
NAMES=['quay','boathouse','signpost','buoy','bundle','flagpole']
def made(name,l): K.lod(l); return build(globals()[name](),cull=True,rays=32)
if __name__=='__main__': d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],K.LOD,len(d['P']),'points',len(d['F']),'triangles'); save(d,sys.argv[2])
