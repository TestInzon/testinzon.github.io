"""rest.py : where one rests and is refreshed, in the painted style (13pages/style-check.md): the campfire's hearth, its half-log seats and wood, the billy on its tripod, the pits' brazier with a
plank on tyres, the warm spring's round of stones. What stands where: rest-core.js (KINDS); flames, sparks and steam are the page's (rest3d.js).
python rest.py NAME OUT.json [0-1]          packed by pack.py OUT rest"""
import rays; from iron import *; import chunky as K
from road import rock
from race import tyre
from farm import tuft
fin=lambda a,b:(a,b)[min(K.LOD,1)]
STONES=['#b9ada0','#a89c90','#c6bbab','#9d938a']; BARK='#7d5a40'; PALE='#d9b480'; CHAR='#40332f'; EMBER='#ff8a2c'; IRON='#5b5a63'; SNOW='#eef4fb'
def stone_(k,p,s,q,seed,col=None): # one stone of a round, half in the earth
    r=Kit(); r+=rock(seed); [e.update(col=pick(STONES,int(seed*7)) if col is None else col) for e in r]; k.put(r,M(p,(0,q,0),s))
def hearth(): # a ring of stones, a bed of ash with embers in it, five logs that lean on each other
    k=Kit(); n=9
    for i in range(n): a=i*TAU/n+.09*J(i+3); s=.155+.03*R(i*3+1); stone_(k,(math.sin(a)*.66,.055,math.cos(a)*.66),(s*1.18,s*(1.0+.25*R(i)),s*.95),a,2.1+i*1.7)
    k.add(lathe([(.62,-.02),(.60,.045),(.30,.085),(0,.095)],fin(18,11)),STONE,'#5d5350',var=0)
    for i in range(fin(15,8)): a=i*2.4; r=.10+.36*math.sqrt((i+.5)/15); k.add(ball(1,6,4),GLASS,pick([EMBER,'#ff6a1c','#ffa63e'],i),M((math.sin(a)*r,.085+.02*R(i),math.cos(a)*r),(J(i),i,0),(.055,.034,.046)),var=0)
    for i in range(5):
        a=i*TAU/5+.3; d=np.array([math.sin(a),0,math.cos(a)]); o=np.array([math.cos(a),0,-math.sin(a)])*.05*J(i+2); p0=d*.50+(0,.10,0)+o; p1=-d*.10+(0,.40+.03*J(i),0)+o; m=p0+(p1-p0)*.55
        k.add(tube([p0,(p0+m)/2,m],.062,fin(8,5),.060),WOOD,BARK,var=.08); k.add(tube([m,(m+p1)/2,p1],.060,fin(8,5),.046),WOOD,CHAR,var=.04); k.add(lathe([(.052,0),(.046,.014),(0,.014)],fin(8,5),(0,)),WOOD,PALE,basis(p0,*(lambda y:(lambda x:(x,y,np.cross(x,y)))(unit(np.cross(y,(.2,.1,1)))))(unit(p0-m))),var=0)
    return k
def seatlog(): # half a trunk, its flat side up at .44, on two short logs. Two of any of the ten sit on it without touching: as long as a bench (BENCH in world-ground.js). Its back is where the bark is
    k=Kit(); w=1.25; r=.235; A=np.linspace(-HP,HP,fin(9,6)); top=.44
    for s0,s1 in ((-1,1),):
        P=[]; F=[]; E=[]
        for u,x in enumerate(np.linspace(-w,w,fin(7,2))):
            for a in A: q=r*(1+.05*J(u*3+a*2)); P.append((x,top-.035-math.cos(a)*q,math.sin(a)*q))
        n=len(A); m=len(P)//n
        for u in range(m-1):
            for j in range(n-1): a,b=u*n+j,u*n+j+1; F+=[(a,b,b+n),(a,b+n,a+n)]; E+=[0,0]
        P=np.array(P); F=np.array(F); c=P.mean(0); g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); mid=P[F].mean(1); out=mid-np.array([0,top,0])*1.; out[:,0]=0; F=np.where((np.sum(g*out,1)<0)[:,None],F[:,::-1],F); k.add((P,F,np.array(E,float)),WOOD,BARK,var=0)
        for s in (-1,1): Q=[(s*w,top-.035-math.cos(a)*r*1.0,math.sin(a)*r*1.0) for a in A]; Q=Q if s<0 else Q[::-1]; k.add(hard([(Q,0)]),WOOD,PALE,var=0)
    k.add(box(2*w+.02,.055,2*r+.015,.022),WOOD,PALE,M((0,top-.027,0)),var=0); [k.add(box(2*w-.3,.006,.012,.002),PLAIN,'#a57f52',M((.05*J(i),top+.002,z)),var=0) for i,z in enumerate((-.12,.02,.13)) if not K.LOD]
    for s in (-1,1): k.add(tube([(s*.84,.09,-.30),(s*.84,.10,.30)],.105,fin(9,6)),WOOD,'#6f5039',var=.05); [k.add(lathe([(.10,0),(.09,.018),(0,.018)],fin(9,6),(0,)),WOOD,PALE,M((s*.84,.095,z*.30),(z*HP,0,0)),var=0) for z in (-1,1)]
    return k
def wood(): # what will burn next: a small pile, and one stump
    k=Kit(); 
    for i,(y,z) in enumerate(((.10,-.22),(.10,0),(.10,.22),(.275,-.11),(.275,.11),(.45,0))): x=.03*J(i+1); k.add(tube([(x-.36,y,z),(x+.36,y+.006,z)],.103,fin(9,6)),WOOD,pick([BARK,'#8a6548','#74543d'],i),var=.05); [k.add(lathe([(.098,0),(.086,.018),(0,.018)],fin(9,6),(0,)),WOOD,PALE,M((x+s*.36,y,z),(0,0,-s*HP)),var=.05) for s in (-1,1)]
    return k
def billy(): # three poles lashed at the top, a chain, the tin over the fire; a stump beside with two mugs
    k=Kit(); top=np.array([0,1.72,0.])
    for i in range(3): a=i*TAU/3+.52; d=np.array([math.sin(a),0,math.cos(a)]); k.add(tube([d*.98+(0,-.05,0),d*.50+(0,.82,0),d*-.07+(0,1.90,0)],.040,fin(8,5),.030),WOOD,pick(['#94694a','#a0744f'],i),var=.05)
    k.add(lathe([(.075,-.07),(.095,-.03),(.095,.04),(.075,.08)],fin(12,8),(0,2)),PLAIN,'#d9b77c',M(top),var=0); k.add(tube([(0,1.70,0),(0,1.02,0)],.013,5),PLAIN,IRON,var=0)
    k.add(tube([(math.sin(a)*.145,.86+math.cos(a)*.165,0) for a in np.linspace(-1.75,1.75,fin(13,7))],.012,5),PLAIN,IRON,var=0)
    k.add(lathe([(0,.56),(.135,.565),(.150,.585),(.150,.84),(.158,.85),(.158,.868),(.143,.868),(.143,.80),(0,.80)],fin(18,11),(1,3,4,5)),TILE,'#8f9698',var=0); k.add(lathe([(.151,.62),(.155,.625),(.155,.665),(.151,.67)],fin(18,11),(0,2)),TILE,'#6e7577',var=0)
    k.add(lathe([(.21,-.05),(.20,.02),(.185,.30),(.175,.315),(0,.315)],fin(13,8),(2,)),WOOD,BARK,M((1.36,0,.02)),var=0); k.add(lathe([(.168,.316),(.160,.324),(0,.324)],fin(13,8),(0,)),WOOD,PALE,M((1.36,0,.02)),var=0)
    for x,z,c in ((1.30,.08,'#f3ead8'),(1.42,-.05,'#5e9bb8')): k.add(lathe([(.046,.324),(.052,.332),(.052,.415),(.056,.42),(.052,.424),(.046,.42),(.046,.40),(0,.40)],fin(12,8),(0,2,3,4)),TILE,c,M((x,0,z)),var=0); k.add(tube([(x+.050+math.cos(a)*.026,.372+math.sin(a)*.030,z) for a in np.linspace(-HP,HP,fin(7,5))],.009,5),TILE,c,var=0)
    return k
def brazier(): # half a drum on three feet, holes round its belly, coals to the brim
    k=Kit(); r=.40; b=.24; h=.50; red='#a8472f'
    [k.add(sweep([(math.sin(a)*.44,-.02,math.cos(a)*.44),(math.sin(a)*.33,b+.05,math.cos(a)*.33)],.065,.065,.016,up=(math.cos(a),0,-math.sin(a))),PLAIN,IRON,var=0) for a in (0.3,.3+TAU/3,.3+2*TAU/3)]
    k.add(lathe([(0,b-.03),(r*.80,b-.02),(r*.97,b+.05),(r*.97,b+.14),(r*1.03,b+.16),(r*1.03,b+.19),(r*.97,b+.21),(r*.97,b+h-.05),(r*1.05,b+h-.03),(r*1.05,b+h+.02),(r*.95,b+h+.03),(r*.92,b+h-.07)],fin(22,13),(1,3,5,7,9)),TILE,red,var=0); k.add(lathe([(r*.92,b+h-.07),(r*.5,b+h-.02),(0,b+h+.005)],fin(22,13)),STONE,'#54484a',var=0)
    for i in range(9): a=i*TAU/9; k.add(lathe([(.044,0),(.040,.012),(0,.012)],fin(10,6),(0,)),GLASS,'#ff8a2c',M((math.sin(a)*r*.972,b+.325,math.cos(a)*r*.972),(0,a,0))@M((0,0,0),(HP,0,0)),var=0)
    for i in range(fin(17,9)): a=i*2.4; q=.30*math.sqrt((i+.5)/17); k.add(ball(1,6,4),GLASS if i%3 else STONE,pick([EMBER,'#ff6a1c','#ffa63e'],i) if i%3 else '#4a3f40',M((math.sin(a)*q,b+h+.02+.02*R(i),math.cos(a)*q),(J(i),i,0),(.075,.055,.065)),var=0)
    for i in range(3): a=i*2.1+.5; d=np.array([math.sin(a),0,math.cos(a)]); k.add(tube([d*.30+(0,b+h+.02,0),d*-.16+(0,b+h+.20,0)],.046,fin(8,5),.040),WOOD,CHAR if i else BARK,var=.05)
    return k
def tyreseat(): # a plank with a stripe over two pairs of tyres
    k=Kit()
    for i,x in enumerate((-.80,.80)): [tyre(k,M((x+.015*J(i*2+j),.095+.205*j,.015*J(i+j*3))),('#f3ecdc','#b4553d')[(i+j)%2],.31,.20) for j in range(2)]
    k.add(box(2.50,.065,.48,.022),WOOD,PALE,M((0,.435,0)),var=0); [k.add(box(2.515,.082,.052,.008),PLAIN,c,M((0,.435,z)),var=0) for c,z in (('#b4553d',-.13),('#f6efdf',-.19))]; return k
def spring(): # warm water in a round of stones up in the snow: six flat ones to sit on (.42 high, at 1.80 from the middle), rounder ones between, snow on their outer heads; a bucket
    k=Kit(); n=6
    k.add(lathe([(2.95,-.06),(2.62,.09),(2.25,.24),(1.86,.36),(1.70,.38)],fin(30,18)),PLASTER,SNOW,var=0); k.add(lathe([(1.70,.38),(1.62,.36),(1.56,.20)],fin(30,18)),STONE,'#8d9aa0',var=0)
    for i in range(n):
        a=i*TAU/n+TAU/12; stone_(k,(math.sin(a)*1.84,.135,math.cos(a)*1.84),(.50,.355,.40),a,3.1+i*2.3)
        b=a+TAU/12; s=.36+.07*R(i*5); p=(math.sin(b)*1.92,.13,math.cos(b)*1.92); stone_(k,p,(s,s*1.05,s*.92),b*1.7,7.7+i*1.9)
        k.add(lathe([(1,0),(.93,.36),(.62,.72),(0,.88)],fin(11,7),(0,)),PLASTER,SNOW,M((math.sin(b)*2.04,.13+s*.62,math.cos(b)*2.04),(0,b,0),(s*.88,s*.44,s*.72)),var=0)
        for j,(da,rr,q) in enumerate(((.17,2.24,.20),(-.20,2.20,.16))): stone_(k,(math.sin(a+da)*rr,.16,math.cos(a+da)*rr),(q,q*.8,q),a+j,i*3+j+.4); k.add(lathe([(1,0),(.9,.4),(.5,.75),(0,.85)],fin(9,6)),PLASTER,SNOW,M((math.sin(a+da)*(rr+.04),.16+q*.45,math.cos(a+da)*(rr+.04)),(0,0,0),(q*.9,q*.5,q*.9)),var=0)
    k.add(lathe([(1.66,.315),(0,.315)],fin(30,18)),GLASS,'#86cfd4',var=0)
    for i in (1,4): b=i*TAU/n+TAU/6; lantern_(k,M((math.sin(b)*1.98,.13+(.36+.07*R(i*5))*1.02,math.cos(b)*1.98),(0,b,0),1.25))
    q=Kit(); q.add(lathe([(0,0),(.115,0),(.125,.02),(.15,.25),(.155,.255),(.140,.258),(.128,.20),(0,.20)],fin(13,8),(1,3,4)),WOOD,'#c08d58',var=0); [q.add(lathe([(.130+.012*(y>.1)*1.2,y),(.139+.014*(y>.1)*1.2,y+.005),(.141+.014*(y>.1)*1.2,y+.03),(.134+.012*(y>.1)*1.2,y+.035)],fin(13,8),(0,2)),PLAIN,IRON,var=0) for y in (.05,.17)]; q.add(tube([(math.sin(a)*.150,.24+math.cos(a)*.17,0) for a in np.linspace(-HP,HP,fin(11,6))],.010,5),PLAIN,IRON,var=0); k.put(q,M((math.sin(1.05)*2.42,.13,math.cos(1.05)*2.42),(0,.5,.0)))
    return k
def ledge(): # the Mountain is too steep for a spring: a shelf of rock that grows out of its side, its head level at 0 and round (3.9), looking to +z; snow lies on it and hangs over the rim. It leans back into the hill
    k=Kit(); n=fin(17,11); Y=[(-.10,3.86,0),(-.75,4.12,-.05),(-1.9,4.0,-.35),(-3.4,3.45,-1.15),(-5.2,2.75,-2.2),(-7.4,1.9,-3.5),(-9.6,.9,-4.9)]; P=[]
    for j,(y,r,b) in enumerate(Y): P.append([((r*(1+(.075 if j else .02)*J(i*3.1+j*7.7)))*math.sin(i*TAU/n+(.5*(j%2))*TAU/n),y+(.32*J(i*1.7+j*3.3) if j else 0),(r*(1+(.075 if j else .02)*J(i*3.1+j*7.7)))*math.cos(i*TAU/n+(.5*(j%2))*TAU/n)+b) for i in range(n)])
    for j in range(len(Y)-1):
        for i in range(n):
            a,b=P[j][i],P[j][(i+1)%n]; o=1 if j%2 else 0; c,d=P[j+1][(i+o)%n],P[j+1][(i+o+(1 if j%2==0 else -0))%n]
            T=[(b,a,P[j+1][i])]+[(b,P[j+1][i],P[j+1][(i+1)%n])] if j%2==0 else [(a,P[j+1][i],P[j+1][(i+1)%n]),(b,a,P[j+1][(i+1)%n])]
            for t,q in enumerate(T): k.add(hard([(q,0)]),STONE,pick(['#8f8a88','#9d9794','#837f80','#a8a29d'],i*1.3+j*5+t),var=.05)
    m=fin(34,17); A=[]; F=[]; rings=[(0,.045),(2.4,.035),(3.55,.02),(3.92,-.05),(4.06,-.20),(4.02,-.42)]
    for a,(r,y) in enumerate(rings):
        for i in range(m): t=i*TAU/m; w=.11*math.sin(t*5+1)+.07*math.sin(t*9+.4); A.append((math.sin(t)*(r+(.5*w if a>2 else 0)),y-(0 if a<4 else .55*abs(w)+(.22*max(0,math.sin(t*7+2)) if a==5 else 0)),math.cos(t)*(r+(.5*w if a>2 else 0))))
    for a in range(len(rings)-1):
        for i in range(m): u,v=a*m+i,a*m+(i+1)%m; F+=([(u,u+m,v+m)] if a==0 else [(u,u+m,v+m),(u,v+m,v)])
    k.add((np.array(A),np.array(F),np.zeros(len(F))),PLASTER,SNOW,var=0); return k
def lantern_(k,m): # a small one on a stone: iron foot, a warm pane all round, a roof
    q=Kit(); q.add(box(.20,.035,.20,.010),PLAIN,IRON,M((0,.017,0)),var=0); q.add(box(.135,.19,.135,.008),GLASS,'#ffc65e',M((0,.13,0)),var=0); [q.add(box(.024,.20,.024,.006),PLAIN,IRON,M((x*.075,.13,z*.075)),var=0) for x in (1,-1) for z in (1,-1)]
    q.add(lathe([(.150,.225),(.150,.245),(.045,.33),(0,.335)],4,(0,),PI/4,PI/4+TAU),PLAIN,IRON,var=0); q.add(tube([(math.sin(a)*.04,.35+math.cos(a)*.04,0) for a in np.linspace(-2.2,2.2,fin(9,5))],.008,5),PLAIN,IRON,var=0); k.put(q,m)
NAMES=['hearth','seatlog','wood','billy','brazier','tyreseat','spring','ledge']
def made(name,l): K.lod(l); return build(globals()[name](),cull=True,rays=32)
if __name__=='__main__':
    import json; d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],len(d['F']),'triangles',d['P'].min(0).round(2),d['P'].max(0).round(2)); json.dump({k:np.asarray(v).round(4).tolist() for k,v in d.items()},open(sys.argv[2],'w'))
