"""road.py : what stands along the ways in the painted style: boulders, a bench, a lamp, and the pieces bridges are built of (plank, post, rail, beam), for tools/painted/pack.py OUT trees.
python road.py NAME OUT.json [0-1]"""
import rays; from iron import *; import chunky as K
from scipy.spatial import ConvexHull
fin=lambda a,b:(a,b)[min(K.LOD,1)]
def rock(seed,flat=.80,bevel=.055): # a few broad planes with worn edges; one round all about 1, its flat head at .80: one stands on it
    n=fin(13,11); P=[]
    for i in range(n): u=1-2*(i+.5)/n; w=math.sqrt(1-u*u); a=i*2.39996+seed; r=1+.16*J(i*3+seed); P.append((math.cos(a)*w*r,np.clip(u*1.05*r,-.8,flat),math.sin(a)*w*r))
    P=np.array(P+[(math.cos(a)*.50*(1+.2*J(seed+a)),flat,math.sin(a)*.50*(1+.2*J(seed+a*2))) for a in np.arange(5)*TAU/5+seed]); H=ConvexHull(P); G={} # its planes: hull triangles that lie in one
    for t,e in zip(H.simplices,H.equations): G.setdefault(tuple(np.round(e,2)),(e[:3],set()))[1].update(t)
    k=Kit(); A=[]
    for key,(nn,S) in G.items():
        S=list(S); c=P[S].mean(0); x=unit(np.cross(nn,(.3,.8,.5))); y=np.cross(nn,x); S.sort(key=lambda i:math.atan2(np.dot(P[i]-c,y),np.dot(P[i]-c,x))); A.append((nn,S,c))
    F=[];b=bevel*fin(1,0); at={}
    for f,(nn,S,c) in enumerate(A):
        for i in S: d=c-P[i]; at[f,i]=P[i]+d*min(.45,b*(.45+1.1*R(i*7+f*3+seed))/max(np.linalg.norm(d),1e-6))
        F.append(([at[f,i] for i in S],0,nn))
    if b:
        E={}
        for f,(nn,S,c) in enumerate(A):
            for q in range(len(S)): i,j=S[q],S[(q+1)%len(S)]; E.setdefault((min(i,j),max(i,j)),[]).append((f,i,j))
        for (i,j),L in E.items():
            if len(L)==2: (f,a,c1),(g,_,_)=L; F.append(([at[f,c1],at[f,a],at[g,a],at[g,c1]],1,unit(A[f][0]+A[g][0])))
        for v in range(len(P)):
            fs=[f for f,(nn,S,c) in enumerate(A) if v in S]
            if len(fs)<3: continue
            nn=unit(sum(A[f][0] for f in fs)); x=unit(np.cross(nn,(.3,.8,.5))); y=np.cross(nn,x); c=np.mean([at[f,v] for f in fs],0); fs.sort(key=lambda f:math.atan2(np.dot(at[f,v]-c,y),np.dot(at[f,v]-c,x))); F.append(([at[f,v] for f in fs],1,nn))
    out=[]
    for Q,e,nn in F:
        Q=[np.array(q) for q in Q]; m=np.cross(Q[1]-Q[0],Q[2]-Q[0]); s=sum((np.cross(Q[i],Q[(i+1)%len(Q)]) for i in range(len(Q))),np.zeros(3)); out.append((Q if np.dot(s,nn)>0 else Q[::-1],e))
    for i,(Q,e) in enumerate(out): h=np.mean([q[1] for q in Q]); k.add(hard([(Q,e)]),STONE,'#c3b9a8' if h>.45 else ('#b3a999','#a9a093','#bab0a0')[i%3],var=0 if e else .07)
    return k
def rocka(): return rock(1.3)
def rockb(): return rock(5.1,bevel=.06)
WOODC,IRON='#b9814e','#4d4a57'
BW=1.25 # half its width: room for any two of the ten, side by side (the owner, 30 Dec 2026: "a double bench for someone to join"); the same number is BENCH in world-ground.js
def bench(): # thick boards on three iron frames, no arms: two broad ones sit out to the very ends; the back begins a hand and a half over the seat, so that tails go out under it; its legs go an arm's length into the earth, for the ground out there is seldom level, and nothing at their feet that would hang in the air; the seat at .47, looks to +z
    k=Kit(); [k.add(box(BW*2,.065,.17,.020),WOOD,WOODC,M((0,.468,z),(0,0,0)),var=.10) for z in (-.17,.02,.21)]; [k.add(box(BW*2,.13,.055,.018),WOOD,WOODC,M((0,y,z),(-.14,0,0)),var=.10) for y,z in ((.79,-.291),(.955,-.314))]
    for x in (-BW+.17,0,BW-.17):
        k.add(sweep([(x,-.62,.29),(x,.02,.26),(x,.43,.22)],.075,.075,.018,up=(0,0,1)),PLAIN,IRON,var=0); k.add(sweep([(x,-.62,-.31),(x,.02,-.27),(x,.45,-.24),(x,1.06,-.356)],.075,.075,.018,up=(0,0,1)),PLAIN,IRON,var=0); k.add(sweep([(x,.415,-.26),(x,.415,.28)],.075,.05,.012),PLAIN,IRON,var=0)
        if x and K.LOD==0: k.add(tube([(x,.24+math.sin(a)*(.13-.012*a),.0+math.cos(a)*(.13-.012*a)) for a in np.linspace(0,7.5,16)],.016,5),PLAIN,IRON,var=0)
    return k
def lamp(): # a turned iron post, a lantern with four panes under a small roof; its light at 2.73
    k=Kit(); k.add(lathe([(.20,-.35),(.20,.10),(.185,.13),(.13,.16),(.105,.30),(.075,.36),(.058,.60),(.052,2.30),(.075,2.34),(.075,2.38),(.05,2.42),(.05,2.50),(.12,2.54),(.17,2.57),(.17,2.60),(0,2.60)] if K.LOD==0 else [(.20,-.35),(.19,.12),(.10,.18),(.055,.5),(.05,2.45),(.17,2.56),(.17,2.60),(0,2.60)],fin(10,6),(2,8,12) if K.LOD==0 else ()),PLAIN,IRON,var=0)
    k.add(lathe([(.095,2.60),(.135,2.88)],4,(),PI/4,PI/4+TAU),GLASS,'#ffdc94',var=0); [k.add(sweep([(math.cos(a)*.108,2.59,math.sin(a)*.108),(math.cos(a)*.150,2.90,math.sin(a)*.150)],.030,.030,.008,up=(0,0,1)),PLAIN,IRON,var=0) for a in np.arange(4)*HP+PI/4]
    k.add(lathe([(.10,2.87),(.225,2.86),(.225,2.90),(.10,3.02),(.035,3.08),(.035,3.10),(.045,3.13),(0,3.17)] if K.LOD==0 else [(.10,2.87),(.225,2.87),(.225,2.90),(.04,3.07),(0,3.14)],fin(8,4),(1,2),PI/4,PI/4+TAU),PLAIN,IRON,var=0)
    if K.LOD==0: k.add(sweep([(-.24,2.26,0),(.24,2.26,0)],.03,.03,.008),PLAIN,IRON,var=0); [k.add(ball(1,7,5),PLAIN,IRON,M((s*.25,2.26,0),s=.032),var=0) for s in (1,-1)]
    return k
def plank(): # across the bridge: 4 long, .36 deep, its face at 0; the maker stretches it a little
    k=Kit(); k.add(box(4,.13,.345,.030),WOOD,'#b98a5a',M((0,-.065,0)),var=0)
    if K.LOD==0: [k.add(lathe([(.026,0),(.018,.010),(0,.012)],6),PLAIN,'#5e5a5c',M((x,-.001,z)),var=0) for x in (-1.72,1.72) for z in (-.085,.085)]
    return k
def post(): # .95 over the deck, a pointed head
    k=Kit(); k.add(sweep([(0,-.42,0),(0,.94,0)],.19,.19,.030,up=(0,0,1)),WOOD,'#b07d54',var=0); k.add(sweep([(0,.93,0),(0,.985,0)],.25,.25,.028,up=(0,0,1)),WOOD,'#a9784f',var=0); k.add(lathe([(.150,.985),(0,1.09)],4,(),PI/4,PI/4+TAU),WOOD,'#a9784f',var=0); return k
def rail(): k=Kit(); k.add(box(.115,.115,1.02,.028),WOOD,'#b98a5a',var=0); return k # 1 long along z
def beam(): k=Kit(); k.add(box(.30,.34,1.03,.035),WOOD,'#85603f',var=0); return k
NAMES=['rocka','rockb','bench','lamp','plank','post','rail','beam']
def made(name,l): K.lod(l); return build(globals()[name](),cull=False,rays=32)
if __name__=='__main__': d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],K.LOD,len(d['P']),'points',len(d['F']),'triangles'); save(d,sys.argv[2])
