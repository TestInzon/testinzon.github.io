"""fount.py : the drinking well on the Mountain's top, in the painted style and the colours of Stamp's hall: two round steps, six white pillars with gold, a dome of blue tiles with golden ribs, and under it a
turned bowl with a small cup over it. What runs and ripples is the page's own (fount3d.js); where one walks there and how high it is: fount-core.js, in the very same numbers.
python fount.py fount OUT.json [0-1]          packed by pack.py OUT fount"""
import rays; from iron import *; import chunky as K
from village import keystone,turned
fin=lambda a,b:(a,b)[min(K.LOD,1)]
WHITE=['#f1ebe0','#e9e1d3','#f6f1e8']; SHADE='#dccfb9'; GOLDC='#e9b23c'; GOLD2='#ffd978'; BLUES=['#3d82bd','#3576b0','#4a90c9','#2f6ca6']
FLOOR=.32; POST=2.75; EAVE=3.18; BEAM=3.02; RISE=3.44 # the numbers of fount-core.js
N=6
at=lambda a,r,y=0:(math.sin(a)*r,y,math.cos(a)*r)
def steps(k):
    for r,y0,y1,n in ((3.50,-.12,.16,fin(22,14)),(3.14,.10,FLOOR,fin(20,12))):
        k.add(lathe([(r-.30,y0),(r-.30,y1-.02)],fin(40,24)),STONE,SHADE,var=0)
        for i in range(n): a=i/n*TAU+(y1>.2)*.13; k.add(keystone(r-.52,r,y0,y1,a+.005,a+TAU/n-.005,.030),STONE,pick(WHITE,i*1.7+y1*9),var=.05)
    k.add(lathe([(2.66,FLOOR-.012),(0,FLOOR-.012)],fin(40,24)),STONE,'#c9bba3',var=0)
    for r0,r1,n,o in ((1.86,2.63,fin(18,12),.1),(1.10,1.83,fin(13,9),.3)): # the floor: two rounds of stones, every third one a little blue
        for i in range(n): a=(i+o)/n*TAU; k.add(keystone(r0,r1,FLOOR-.06,FLOOR+.004*R(i*3),a+.007/r0,a+TAU/n-.007/r0,.018),STONE,'#bcd3e0' if i%3==0 else pick(WHITE,i*2.3+r0),var=.05)
def post(k,a): # a round foot, a slender shaft, a golden ring at either end, a head that carries the beam
    q=Kit(); y=FLOOR; n=fin(18,11)
    q.add(box(.52,.12,.52,.03),STONE,WHITE[1],M((0,y+.05,0)),var=0)
    q.add(lathe([(.245,y+.10),(.255,y+.15),(.235,y+.205),(.200,y+.225),(.185,y+.27),(.178,y+.34)],n,(0,1,2,3)),STONE,WHITE[0],var=0)
    q.add(turned([(.178,y+.33),(.184,y+.90),(.176,y+1.60),(.158,BEAM-.42)],9,18,lambda v:.075,()),PLASTER,WHITE[2],var=0)
    for v,r in ((y+.335,.196),(BEAM-.42,.178)): q.add(lathe([(r-.03,v-.035),(r,v-.025),(r+.006,v),(r,v+.025),(r-.03,v+.035)],n,(0,3)),GOLD,GOLDC,var=0)
    q.add(lathe([(.160,BEAM-.39),(.175,BEAM-.30),(.235,BEAM-.17),(.262,BEAM-.14),(.262,BEAM-.10)],n,(2,3)),STONE,WHITE[0],var=0)
    if not K.LOD: [q.add(ball(.040,8,5),GOLD,GOLD2,M(at(j*TAU/8,.236,BEAM-.205)),var=0) for j in range(8)]
    q.add(box(.56,.11,.56,.028),STONE,WHITE[1],M((0,BEAM-.045,0)),var=0); k.put(q,M(at(a,POST),(0,a,0)))
def dome(k):
    R_=3.02; H=1.52; prof=lambda t:(R_*math.cos(t*HP*.97),RISE+H*math.sin(t*HP*.97)) # the blue half round
    n=fin(40,30); k.add(lathe([(POST-.27,BEAM),(POST+.27,BEAM),(POST+.27,BEAM+.19),(POST+.33,BEAM+.22),(EAVE,BEAM+.31),(EAVE,BEAM+.38),(EAVE-.06,BEAM+.42),(R_-.10,BEAM+.44)],n,(3,5)),STONE,WHITE[0],var=0)
    k.add(flip(lathe([(POST-.27,BEAM),(POST-.27,BEAM+.30)],n)),STONE,WHITE[1],var=0)
    k.add(lathe([(POST+.262,BEAM+.075),(POST+.292,BEAM+.085),(POST+.292,BEAM+.125),(POST+.262,BEAM+.135)],n,(0,2)),GOLD,GOLDC,var=0); k.add(lathe([(EAVE-.01,BEAM+.315),(EAVE+.025,BEAM+.33),(EAVE+.025,BEAM+.365),(EAVE-.01,BEAM+.375)],n,(0,2)),GOLD,GOLDC,var=0)
    m=fin(7,5); T=[j/m for j in range(m+1)]
    for j in range(m): # the tiles, course over course, each with a lip over the one below; at last a smooth cap
        r0,y0=prof(T[j]*.965); r1,y1=prof(T[j+1]*.965); c=max(fin(7,6),round(r0*TAU/fin(.44,.66))); d=.035
        if K.LOD: k.add(lathe([(r0+.016,y0-.008),(r0+.016,y0+.014),(r1+.004,y1+.004)],30,(0,)),TILE,BLUES[j%4],var=0); continue
        for i in range(c):
            a0,a1=(i+(j%2)*.5+.02)/c*TAU,(i+(j%2)*.5+.98)/c*TAU; am=(a0+a1)/2; u=unit(np.array([y1-y0,r0-r1])); ox,oy=u[0]*d,u[1]*d; P=lambda a,r,y:at(a,r,y)
            A,B,C,D=P(a0,r0+ox,y0+oy+.020),P(a1,r0+ox,y0+oy+.020),P(a1,r1+.006,y1+.006),P(a0,r1+.006,y1+.006); m0=P(am,r0*1.004+ox*1.2,y0+oy-.035); mt=P(am,r1+.010,y1+.010); A_,B_,m_=P(a0,r0-.01,y0+.0),P(a1,r0-.01,y0+.0),P(am,r0-.008,y0-.05)
            k.add(hard([((A,m0,mt,D),0),((m0,B,C,mt),0),((A_,m_,m0,A),1),((m_,B_,B,m0),1)]),TILE,pick(BLUES,i*3.7+j*5),var=.07)
    k.add(lathe([(R_*.985*math.cos(t*HP*.965),RISE-.012+H*.985*math.sin(t*HP*.965)) for t in np.linspace(0,1,fin(9,6))],n),TILE,'#2a5f93',var=0)
    for i in range(12 if not K.LOD else 6): a=(i+.5)*TAU/(12 if not K.LOD else 6); k.add(tube([at(a,prof(t)[0]+fin(.045,.050),prof(t)[1]+fin(.035,.045)) for t in np.linspace(.0,.97,fin(9,11))],fin(.040,.050),fin(6,4)),GOLD,GOLDC,var=0)
    for i in range(N): a=(i+.5)*TAU/N; k.add(lathe([(.10,0),(.115,.03),(.06,.07),(.05,.10),(.09,.125)],fin(12,7),(0,1)),GOLD,GOLDC,M(at(a,POST+.19,BEAM+.42)),var=0); k.add(ball(.105,fin(12,7),6),GOLD,GOLD2,M(at(a,POST+.19,BEAM+.62)),var=0)
    y=RISE+H; k.add(lathe([(.36,y-.075),(.38,y-.02),(.27,y+.05),(.15,y+.10),(.11,y+.20),(.17,y+.27),(.17,y+.31),(.07,y+.37),(.05,y+.44)],fin(18,11),(0,1,4,5,6)),GOLD,GOLDC,var=0)
    k.add(lathe([(0,y+.42),(.10,y+.46),(.155,y+.55),(.150,y+.64),(.095,y+.76),(.035,y+.90),(0,y+.98)],fin(16,10)),GOLD,GOLD2,var=0) # a golden drop
    # under it: a pale ceiling with a golden star, and the lamp on its chain
    k.add(flip(lathe([(POST-.23,BEAM+.262),(2.3,BEAM+.74),(1.62,BEAM+1.10),(.80,BEAM+1.34),(0,BEAM+1.40)],fin(36,22))),PLASTER,'#dcebf4',var=0)
    for i in range(N): a=i*TAU/N; k.add(tube([at(a,POST-.30,BEAM+.30),at(a,2.27,BEAM+.72),at(a,1.60,BEAM+1.075),at(a,.80,BEAM+1.315),at(a,.10,BEAM+1.37)],.030,fin(6,4)),GOLD,GOLDC,var=0)
    k.add(tube([(0,BEAM+1.38,0),(0,BEAM+.52,0)],.014,5),GOLD,GOLDC,var=0); l=BEAM+.10
    k.add(lathe([(.165,l+.285),(.185,l+.30),(.17,l+.34),(.03,l+.44)],fin(12,8),(1,2)),GOLD,GOLDC,var=0); k.add(lathe([(.115,l+.02),(.150,l+.12),(.150,l+.20),(.125,l+.29)],fin(12,8)),GLASS,'#ffc65e',var=0); k.add(lathe([(0,l-.09),(.04,l-.06),(.13,l),(.14,l+.03),(.115,l+.045)],fin(12,8),(2,3)),GOLD,GOLDC,var=0)
    if not K.LOD: [k.add(tube([at(i*TAU/6,.138,l+.03),at(i*TAU/6,.166,l+.16),at(i*TAU/6,.138,l+.29)],.012,4),GOLD,GOLDC,var=0) for i in range(6)]
def bowl(k): # a turned foot, a wide bowl with a broad rim at drinking height, a slender stem and a small cup the water springs from
    y=FLOOR; n=fin(34,20)
    k.add(lathe([(.74,y-.02),(.76,y+.05),(.70,y+.10),(.58,y+.12)],n,(1,2)),STONE,WHITE[1],var=0)
    k.add(turned([(.58,y+.11),(.44,y+.16),(.36,y+.24),(.40,y+.31),(.62,y+.38),(.86,y+.47),(1.00,y+.57),(1.045,y+.64)],12,18,lambda v:.055*(y+.34<v<y+.62),()),STONE,WHITE[0],var=0)
    k.add(lathe([(.385,y+.205),(.425,y+.225),(.425,y+.255),(.385,y+.275)],n,(0,2)),GOLD,GOLDC,var=0)
    k.add(lathe([(1.035,y+.625),(1.075,y+.645),(1.090,y+.685),(1.075,y+.73),(1.040,y+.75),(1.005,y+.75),(.980,y+.735),(.968,y+.69)],n,(1,2,3,5,6)),STONE,WHITE[2],var=0) # the rim: one hand broad, paws rest on it, and a face gets over it to the water
    k.add(lathe([(1.085,y+.665),(1.101,y+.675),(1.101,y+.700),(1.085,y+.710)],n,(0,2)),GOLD,GOLDC,var=0)
    k.add(flip(lathe([(.64,y+.45),(.89,y+.55),(.972,y+.72)],n)),STONE,'#9fc9d6',var=0); k.add(lathe([(.66,y+.452),(0,y+.44)],n),STONE,'#7fb9cb',var=0)
    k.add(turned([(.21,y+.44),(.19,y+.60),(.13,y+.72),(.095,y+.86),(.105,y+.96),(.15,y+1.00),(.12,y+1.04),(.19,y+1.08),(.29,y+1.15),(.335,y+1.225)],8,14,lambda v:.07*(y+1.06<v<y+1.2),(5,6)),STONE,WHITE[0],var=0)
    k.add(lathe([(.33,y+1.215),(.358,y+1.23),(.358,y+1.262),(.33,y+1.275),(.30,y+1.262)],fin(22,13),(0,2,3)),GOLD,GOLDC,var=0); k.add(flip(lathe([(.10,y+1.16),(.24,y+1.20),(.305,y+1.265)],fin(22,13))),STONE,'#9fc9d6',var=0); k.add(lathe([(.11,y+1.162),(0,y+1.162)],fin(22,13)),STONE,'#9fc9d6',var=0)
def fount():
    k=Kit(); steps(k); bowl(k); [post(k,(i+.5)*TAU/N) for i in range(N)]; dome(k); return k
NAMES=['fount']
def made(name,l): K.lod(l); return build(globals()[name](),cull=True,rays=40)
if __name__=='__main__':
    import json; d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],len(d['F']),'triangles',d['P'].min(0).round(2),d['P'].max(0).round(2)); json.dump({k:np.asarray(v).round(4).tolist() for k,v in d.items()},open(sys.argv[2],'w'))
