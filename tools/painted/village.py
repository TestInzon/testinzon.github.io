"""village.py : what stands on the village's square and round it, in the painted style: the well, the four stalls (two of fruit and bread, the merchants' for clothes and for the house), the hay cart, bushes, a fallen
log and the pieces of the fence (stake, tall, bar, leaf). Each fits the place and the size of the one it follows (tools/blender/places/village.py, square.py), so nobody walks another way because of it.
python village.py NAME OUT.json [0-1]          packed by pack.py OUT village"""
import os,sys,rays; from iron import *; import chunky as K, parts as Q_; sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../blender/places')); from logo13 import dove,solid
fin=lambda a,b:(a,b)[min(K.LOD,1)]
DARK,OAKC,LIGHT,IRON='#6e4a32','#94663f','#bb8a58','#474450'
c0=Col(wood=DARK,dark='#4c3324',roof=['#b9553f','#c4634a','#a94a38','#cb7052'],stone=['#bdb2a6','#a89c94','#cbbfae','#9b9190'],iron=IRON)
def ring(k,rad,rows,n,low,h,col): # courses of set stones round a middle
    for r in range(rows):
        for i in range(n):
            q=r*17+i*3.3; a0=(i+(r%2)*.5+.05*J(q))/n*TAU+.020/rad; a1=(i+1+(r%2)*.5+.05*J(q+3.3 if i<n-1 else r*17))/n*TAU-.020/rad; y0,y1=low+r*h/rows+.012,(r+1)*h/rows+(low if low>0 else 0)-.012; d=rad+.05*R(q+5); g=fin(3,2); P=[(math.sin(a0+(a1-a0)*t),math.cos(a0+(a1-a0)*t)) for t in np.linspace(0,1,g)]
            b=.035*fin(1,0); L=[]
            I=lambda t,e:(math.sin(a0+(a1-a0)*t+(b if t<.5 else -b)*e),math.cos(a0+(a1-a0)*t+(b if t<.5 else -b)*e))
            for u in range(g-1):
                t0,t1=u/(g-1),(u+1)/(g-1); A,B=I(t0,1 if u==0 else 0),I(t1,1 if u==g-2 else 0); L.append(([(A[0]*d,y0+b,A[1]*d),(B[0]*d,y0+b,B[1]*d),(B[0]*d,y1-b,B[1]*d),(A[0]*d,y1-b,A[1]*d)],0)); C_,D_=P[u],P[u+1]; e=d-.05
                L.append(([(A[0]*d,y1-b,A[1]*d),(B[0]*d,y1-b,B[1]*d),(D_[0]*e,y1,D_[1]*e),(C_[0]*e,y1,C_[1]*e)],1))
                if b: L.append(([(C_[0]*e,y0,C_[1]*e),(D_[0]*e,y0,D_[1]*e),(B[0]*d,y0+b,B[1]*d),(A[0]*d,y0+b,A[1]*d)],1))
            if b: A,C_=I(0,1),P[0]; B,D_=I(1,1),P[-1]; e=d-.05; L+=[([(C_[0]*e,y0,C_[1]*e),(A[0]*d,y0+b,A[1]*d),(A[0]*d,y1-b,A[1]*d),(C_[0]*e,y1,C_[1]*e)],1),([(B[0]*d,y0+b,B[1]*d),(D_[0]*e,y0,D_[1]*e),(D_[0]*e,y1,D_[1]*e),(B[0]*d,y1-b,B[1]*d)],1)]
            k.add(hard(L),STONE,pick(col,q+1),var=.12)
def well(): # a ring of set stones, two posts, a roof of thick tiles, the bucket on its rope
    k=Kit(); k.add(lathe([(1.02,-.25),(1.02,1.10)],fin(22,18)),STONE,'#6f645f',var=0); k.add(flip(lathe([(.80,.55),(.80,1.18)],fin(22,18))),STONE,'#6b625e',var=0); k.add(lathe([(.82,.80),(0,.80)],16),GLASS,'#5b93b4',var=0)
    ring(k,1.115,fin(4,3),fin(11,8),-.02,1.10,c0.stone)
    n=fin(10,8)
    for i in range(n): a=(i+.5)/n*TAU; w=2*math.sin(PI/n)*1.12-.03; k.add(box(w,.15+.03*R(i),.44,.045),STONE,pick(['#d2c6b6','#c5b9ab','#dbd0bf'],i),M((math.sin(a)*1.0,1.17,math.cos(a)*1.0),(0,a+.02*J(i),0)),var=.06)
    for s in (1,-1):
        k.add(sweep([(s*1.03,1.14,0),(s*1.02,1.8,0),(s*1.03,3.80,0)],.20,.20,.036,up=(0,0,1),wide=lambda t:1.12-.18*t),WOOD,OAKC,var=0)
        for z in (1,-1): k.add(sweep([(s*1.03,2.45,0),(s*1.03,2.72,z*.18),(s*1.03,2.93,z*.48)],.11,.11,.022,up=(1,0,0)),WOOD,DARK,var=0)
    for z in (1,-1): k.add(sweep([(-1.26,2.99,z*.50),(1.26,2.99,z*.50)],.12,.12,.024,up=(0,1,0)),WOOD,DARK,var=0) # what the roof lies on
    k.add(sweep([(-1.28,2.36,0),(1.28,2.36,0)],.15,.15,.034,up=(0,1,0)),WOOD,LIGHT,var=0); k.add(tube([(-.20,2.36,0),(.20,2.36,0)],.135,fin(9,6)),WOOD,'#d9bf8c',var=0)
    if K.LOD==0: [k.add(tube([(x+math.cos(a)*0,2.36+math.sin(a)*.143,math.cos(a)*.143) for a in np.linspace(0,TAU,11)],.017,4),WOOD,'#c8ab74',var=0) for x in (-.15,-.09,-.03,.03,.09,.15)]
    k.add(tube([(1.26,2.36,0),(1.40,2.36,0),(1.42,2.10,.10),(1.62,2.08,.11)],.028,6),PLAIN,IRON,var=0); k.add(tube([(0,2.30,.13),(.01,1.66,.13)],.022,5),WOOD,'#d9bf8c',var=0)
    b=Kit(); m=fin(10,7); [b.add(hard([([(math.sin(a)*.155,0,math.cos(a)*.155),(math.sin(a2)*.155,0,math.cos(a2)*.155),(math.sin(a2)*.215,.35,math.cos(a2)*.215),(math.sin(a)*.215,.35,math.cos(a)*.215)],0)]),WOOD,LIGHT,var=.16) for a,a2 in ((i*TAU/m,(i+.94)*TAU/m) for i in range(m))]; b.add(lathe([(.150,.02),(.200,.33),(.165,.33),(0,.27)],m,(1,)),WOOD,'#6b472f',var=0); [b.add(lathe([(r,y),(r+.016,y+.005),(r+.020,y+.05),(r+.004,y+.055)],m,(0,2)),PLAIN,IRON,var=0) for y,r in ((.05,.164),(.26,.200))]; b.add(tube([(math.cos(a)*.20,.33+math.sin(a)*.20,0) for a in np.linspace(0,PI,9)],.014,5),PLAIN,IRON,var=0); k.put(b,M((.01,1.18,.13),(0,.4,.05)))
    v=Q_.Roof(2.06,1.30,3.02,.92,over=.34,side=.30,sag=.05,curve=1.08); q=Kit(); v.tiles(q,c0,3,fin(4,3),.42); v.boards(q,c0); v.ridge(q,c0,5,fin(6,4),.12); k.put(q)
    return k
MARBLE=['#e6dcd2','#d9cdc3','#efe6db','#cfc3bb']
def keystone(r0,r1,y0,y1,a0,a1,c=.03): # one stone of a round rim: a block bent round the middle
    m,w=(r0+r1)/2,(a1-a0)/2; V,F,E=box(2.,y1-y0,r1-r0,c); V=np.array(V,float); W_=V.copy(); x=np.sign(V[:,0])*(w-(1-np.abs(V[:,0]))/m); r=m+V[:,2]; W_[:,0]=np.sin(x)*r; W_[:,2]=np.cos(x)*r; W_[:,1]+=(y0+y1)/2; t=(a0+a1)/2; c_,s_=math.cos(t),math.sin(t); return (np.stack([W_[:,0]*c_+W_[:,2]*s_,W_[:,1],W_[:,2]*c_-W_[:,0]*s_],1),F,E)
def turned(prof,lobes,n,deep,edge=()): # a turned stone, carved into lobes where deep(y) is more than nothing
    if K.LOD: return lathe(prof,n,edge)
    n=lobes*4; V,F,E=lathe(prof,n,edge); V=np.array(V,float); a=np.arctan2(V[:,0],V[:,2]); k=1-np.array([deep(y) for y in V[:,1]])*(1-np.abs(np.sin(a*lobes/2+.0001))**.8); V[:,0]*=k; V[:,2]*=k; return V,F,E
smooth_=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def step13(): # the oblong step the 13 stands on, so that the bowl's rim hides nothing of it from whoever stands below
    n=fin(8,4); O=[(math.cos(a)*.160+.405,math.sin(a)*.160) for a in np.linspace(-HP,HP,n)]+[(math.cos(a)*.160-.405,math.sin(a)*.160) for a in np.linspace(HP,3*HP,n)]; s=slab(O,.10,.022); V=s[0]; return (np.stack([V[:,0],V[:,2]+2.362,-V[:,1]],1),*s[1:])
def fountain(): # two bowls and a cup of carved stone, flowers round its foot; on the cup, which is wider than both its figures, the 13 of gold. The water is the game's own (square3d.js): it falls from r 1.05, y 1.90 to r 1.37, y .70
    k=Kit(); n=fin(26,16); k.add(lathe([(2.50,-.05),(2.50,.10)],n),STONE,'#8f847c',var=0)
    for i in range(n): a=(i+.06*J(i))/n*TAU; k.add(keystone(2.46,2.74,-.06,.13+.018*R(i),a+.008,a+TAU/n-.008,.034),STONE,pick(MARBLE,i*1.7),var=.08)
    k.add(lathe([(2.52,.08),(2.44,.15),(2.12,.17),(1.90,.17)],fin(28,18)),PLASTER,'#6b4a34',var=0)
    k.add(lathe([(1.86,.0),(1.86,.74)],fin(30,20)),STONE,'#a89b90',var=0); ring(k,1.89,2,fin(20,14),.10,.57,MARBLE)
    n=fin(20,14)
    for i in range(n): a=(i+.07*J(i+4))/n*TAU; k.add(keystone(1.585,2.12,.66+.012*J(i),.90,a+.007,a+TAU/n-.007,.042),STONE,pick(MARBLE[:3],i*2.3+1),var=.07)
    k.add(flip(lathe([(1.61,.27),(1.61,.80)],fin(28,18))),STONE,'#b9c4c6',var=0); k.add(lathe([(1.62,.29),(0,.28)],fin(28,18)),STONE,'#a9bcc4',var=0)
    k.add(turned([(.64,.26),(.62,.40),(.54,.46),(.36,.55),(.235,.70),(.20,.98),(.215,1.24),(.27,1.30),(.29,1.35),(.27,1.40),(.36,1.46)],8,14,lambda y:.16*max(0,1-abs(y-.96)/.36),(1,6,7,8)),STONE,MARBLE[1],var=0)
    k.add(turned([(.12,1.37),(.36,1.42),(.58,1.48),(.80,1.585),(.96,1.70),(1.035,1.79),(1.07,1.81),(1.075,1.87),(1.04,1.905),(.98,1.91),(.90,1.86),(.55,1.73),(0,1.70)],16,26,lambda y:.075*(1.45<y<1.75),(5,7,8)),STONE,MARBLE[2],var=0)
    k.add(turned([(.30,1.68),(.28,1.78),(.19,1.86),(.165,1.94),(.17,2.00),(.225,2.04),(.225,2.08),(.19,2.11),(.33,2.155),(.47,2.235),(.555,2.325),(.585,2.33),(.60,2.36),(.575,2.385),(0,2.385)],12,18,lambda y:.10*(2.13<y<2.30),(5,11,12)),STONE,MARBLE[0],var=0)
    k.add(step13(),STONE,MARBLE[1],var=0)
    for V,F in solid(*fin((.016,.05),(.06,.24,.095,.027,.027,3.2,1,.012))): # the 13: the logo's own curves, a soft face, no seam (logo13.py). It stands on its step, the lowest feather by its lowest curve
        y=V[:,1].clip(0,1); a,b,c=(hexc(q) for q in ('#d08c1e','#efab2b','#ffcb4e')); g=(a*(1-smooth_(y/.45))[:,None]+b*smooth_(y/.45)[:,None]); g=g*(1-smooth_((y-.4)/.6)*.75)[:,None]+c*(smooth_((y-.4)/.6)*.75)[:,None] # darker low down, as gold is painted
        k.add((V*1.12,F,np.zeros(len(F))),GOLD,g,M((0,2.455,0)),var=0)
    G=('#4f8339','#649a42','#7fb04e','#3f7336'); B=('#ff7d98','#ffd35c','#fff6ea','#ff9a55','#c791ef','#ffa9c6'); m=fin(48,26)
    for i in range(m):
        a=(i+.35*R(i))/m*TAU; r=2.27+.09*J(i+7); o=np.array([math.sin(a)*r,.165,math.cos(a)*r])
        for q in range(fin(5,3)): # a tuft: leaves that lean out from its middle
            e=q*2.39996+i; z=unit(np.array([math.cos(e)*.85,.62+.5*R(i+q*3),math.sin(e)*.85])); x=unit(np.cross((0,1,0),z)); y=np.cross(z,x); k.add(Q_.leaf(fin(.082,.118)*(.8+.45*R(i*5+q))),LEAF,pick(G,i+q*7),basis(o+np.array([z[0]*.065,.055+.055*R(q+i*2),z[2]*.065]),x,y,z),var=.10)
        for q in range(fin(2,1)): b=a+(q-.5)*.05; s=r+.10*J(i*3+q); K.LOD==0 and k.add(tube([(math.sin(a)*r,.16,math.cos(a)*r),(math.sin(b)*s,.312+.05*R(i+q*4),math.cos(b)*s)],.010,3),LEAF,G[0],var=0); Q_.blossom(k,M((math.sin(b)*s,.315+.05*R(i+q*4),math.cos(b)*s),(0,b+.5*J(q+i),0))@M((0,0,0),(-.95+.35*J(i*2+q),0,0)),B[(i*2+q)%6],fin(.058,.075))
    return k
def cloth(k,c1,w=3.6): # thick striped cloth between its poles: it sags, its front hangs down in scallops
    n=9; y=lambda x,t:3.03-t*.60-.11*math.sin(t*PI)*(1+.45*math.sin(x*3)); z=lambda t:-.95+t*2.30; g=fin(5,2)
    for i in range(n):
        x0,x1=(i/n-.5)*w,((i+1)/n-.5)*w; col=c1 if i%2==0 else '#fbf0da'; bow=lambda u:.035*math.sin(u*PI); X=[0,.5,1] if K.LOD==0 else [0,1]
        at=lambda u,t,o:(x0+(x1-x0)*u,y(x0+(x1-x0)*u,t)+bow(u)*.7*(1-t**3)+o,z(t)); H=[(at(b,0,-.002),at(a,0,-.002),at(a,0,.004),at(b,0,.004)) for a,b in zip(X[:-1],X[1:])] # its hem: closed at the back and at both ends
        if i in (0,n-1): e=0 if i==0 else 1; H+=[(lambda q:q if e else q[::-1])((at(e,(j+1)/g,-.002),at(e,j/g,-.002),at(e,j/g,.004),at(e,(j+1)/g,.004))) for j in range(g)]
        k.add(hard([(list(q),0) for q in H]),PLASTER,col,var=0)
        for s,o,mat in ((1,.004,0),(-1,-.002,1)):
            L=[]
            for a,b in zip(X[:-1],X[1:]):
                for j in range(g): t0,t1=j/g,(j+1)/g; P=[(x0+(x1-x0)*u,y(x0+(x1-x0)*u,t)+bow(u)*.7*(1-t**3)+o,z(t)) for u,t in ((a,t1),(b,t1),(b,t0),(a,t0))]; L.append((P if s>0 else [P[0],P[3],P[2],P[1]] ,0)) # both sides bent along the same line, or one looks through
            m=np.concatenate([np.array(P,float) for P,_ in L]); F=[f for h in range(len(L)) for f in ((h*4,h*4+1,h*4+2),(h*4,h*4+2,h*4+3))]; uu=np.round(m,4); _,ix,inv=np.unique(uu,axis=0,return_index=True,return_inverse=True); k.add((m[ix],inv.ravel()[np.array(F)],np.zeros(len(F))),PLASTER,col if s>0 else '#e9d6b4' if i%2 else c1,var=0)
        yb=y((x0+x1)/2,1); d=.30; P=[(x0,yb+.02),(x0,yb-.10)]+[((x0+x1)/2-math.cos(a)*(x1-x0)/2,yb-.12-math.sin(a)*(d-.12)) for a in np.linspace(.25,PI-.25,fin(6,3))]+[(x1,yb-.10),(x1,yb+.02)]; k.add(slab([(x,yy) for x,yy in P],.045,.014),PLASTER,col,M((0,0,1.335)),var=0); k.add(slab([(-x,yy) for x,yy in P[::-1]],.012,.004),PLASTER,col,M((0,0,1.335),(0,PI,0)),var=0)
def dome(n): return lathe([(.93,-.36),(.86,.50),(0,1)] if K.LOD else [(.90,-.44),(.98,.12),(.66,.74),(0,1)],n) # a fruit, a loaf in a heap: nobody sees it from below
def apple(k,p,r,col,seed): k.add(dome(6),PLAIN,col,M(p,(.3*J(seed),seed,.3*J(seed+1)),(r,r*.92,r)),var=.12); K.LOD==0 and seed%4==0 and k.add(box(.012,.05,.012,.003),WOOD,DARK,M((p[0],p[1]+r*.98,p[2]),(.3,0,.2)),var=0)
def loaf(k,p,seed,s=1.,col=None): # a round-backed loaf with three cuts
    col=col or pick(['#c98645','#d79a56','#b8743a'],seed); m=M(p,(0,seed*1.3,0),(.105*s,.082*s,.165*s)); k.add(dome(7),PLASTER,col,m,var=.05)
    if K.LOD==0: [k.add(hard([([(-.06*s,.066*s,(z+.012)*s),(.05*s,.072*s,(z+.026)*s),(.06*s,.066*s,(z-.006)*s),(-.05*s,.072*s,(z-.022)*s)],0)]),PLASTER,'#f6e0b4',M((p[0],p[1]+.012*s,p[2]),(0,seed*1.3,0)),var=0) for z in (-.075,0,.075)]
def crate(k,m,w=.58,d=.62): # slats and four corners, tipped to whoever buys
    q=Kit()
    if K.LOD: [q.add(box(w,.17,.03,.010),WOOD,LIGHT,M((0,.02,s*d/2)),var=.14) for s in (1,-1)]; [q.add(box(.03,.17,d,.010),WOOD,OAKC,M((s*w/2,.02,0)),var=.14) for s in (1,-1)]; q.add(sheet(1,1,lambda u,v:((.5-u)*-w,-.02,(.5-v)*-d*-1)),WOOD,'#7a5334',var=0); k.put(q,m); return
    q.add(box(w-.04,.03,d-.04,.008),WOOD,'#7a5334',M((0,-.05,0)),var=0)
    for s in (1,-1): [q.add(box(w,.075,.024,.010),WOOD,LIGHT,M((0,y,s*d/2)),var=.14) for y in (-.03,.065)]; [q.add(box(.024,.075,d,.010),WOOD,LIGHT,M((s*w/2,y,0)),var=.14) for y in (-.03,.065)]; [q.add(box(.05,.19,.05,.012),WOOD,OAKC,M((s*(w/2-.03),.015,z*(d/2-.03))),var=0) for z in (1,-1)]
    k.put(q,m)
def frame_(k,c1): # the stall itself: poles, counter, boards, cloth
    for x in (1,-1):
        for z,h in ((.80,2.40),(-.80,2.88)): k.add(sweep([(x*1.60,-.12,z),(x*1.60,h*.5,z+.01),(x*1.60,h,z)],.145,.145,.030,up=(0,0,1)),WOOD,DARK,var=0); k.add(box(.22,.15,.22,.034),STONE,'#b3a89c',M((x*1.60,.03,z)),var=.05)
        k.add(sweep([(x*1.60,2.34,.86),(x*1.60,2.50,.10),(x*1.60,2.84,-.86)],.10,.12,.024,up=(0,1,0)),WOOD,DARK,var=0); k.add(sweep([(x*1.60,1.85,-.80),(x*1.60,2.15,-.70),(x*1.60,2.62,-.34)],.085,.085,.018,up=(1,0,0)),WOOD,OAKC,var=0)
    k.add(sweep([(-1.76,2.34,.84),(0,2.32,.84),(1.76,2.34,.84)],.11,.11,.024,up=(0,1,0)),WOOD,DARK,var=0); k.add(sweep([(-1.76,2.84,-.82),(1.76,2.84,-.82)],.11,.11,.024,up=(0,1,0)),WOOD,DARK,var=0)
    for z,w in ((.13,.27),(.41,.27),(.70,.29)): k.add(box(3.36,.085,w,.024),WOOD,LIGHT,M((0,.955,z),(0,0,.003*J(z*9))),var=.08)
    n=9
    for i in range(n): x=((i+.5)/n-.5)*3.14; k.add(box(3.14/n-.014,.84+.03*J(i),.055,.018),WOOD,pick([OAKC,'#a06f45','#8a5e3a'],i*2.3),M((x,.47,.80+.008*J(i+4)),(0,0,.010*J(i+7))),var=.08)
    k.add(box(3.24,.10,.05,.016),WOOD,DARK,M((0,.24,.845)),var=0); k.add(box(3.24,.09,.05,.016),WOOD,DARK,M((0,.80,.845)),var=0); [k.add(box(.05,.84,.60,.016),WOOD,OAKC,M((s*1.57,.47,.48)),var=.05) for s in (1,-1)]
    cloth(k,c1)
def stall(c1,goods):
    k=Kit(); frame_(k,c1); C=[['#d8432f','#c93a2c'],['#f08a2e','#f29a3e'],['#8fbf4a','#a2c957'],['#f2c84b','#eebb3a'],['#8a3f74','#9c4d84']]
    for b in range(5):
        x=(b-2)*.635; m=M((x,1.10,.44),(.30,0,.0)); crate(k,m)
        if goods==0:
            for i in range(fin(14,7)): n=4 if K.LOD==0 else (3,2)[(i%5)>2]; u=(i%n-1.5 if K.LOD==0 else (i%5)-(1 if n==3 else 3.5)); v=i//n if K.LOD==0 else i//5*2+(n==2); o=m @ np.array([u*(.50/4 if K.LOD==0 else .185)+.015*J(i+b),.055+.028*R(i*3+b),(v-fin(1.7,1))*fin(.155,.20),1]); apple(k,o[:3],fin(.078,.10)*(.92+.16*R(i+b*7)),pick(C[b],i+b),i+b*13)
        elif b in (0,3): [loaf(k,(m @ np.array([(i%2-.5)*.25,.075,(i//2-1)*.17,1]))[:3],HP/1.3+.2*J(i+b),1.15) for i in range(6)]
        elif b in (1,4): # rolls
            for i in range(fin(12,9)): n=fin(4,3); u=(i%n)-(n-1)/2; v=i//n; o=m @ np.array([u*(.50/n),.06+.02*R(i),(v-1)*.18,1]); k.add(dome(6),PLASTER,pick(['#dba05c','#e6b473','#cf8f4c'],i+b),M(o[:3],(0,i,0),(.082,.062,.082)),var=.06)
        else: # long ones, standing up
            for i in range(7): a=(i-3)*.075; o=m @ np.array([a,-.045,-.12+.10*(i%2),1]); k.add(tube([tuple(o[:3])]+[tuple(o[:3]+np.array([a*.4,.30,-.03]))]*(K.LOD==0)+[tuple(o[:3]+np.array([a*.7,.555+.05*R(i),-.05]))],.045,fin(7,4),.035),PLASTER,pick(['#d39148','#c98240','#dfa35a'],i),var=.06)
    for i,(x,z,r) in enumerate(((1.15,1.12,.24),(1.62,1.18,.19),(-1.35,1.14,.22))): # baskets and a sack before it
        q=Kit(); q.add(lathe([(.72,0),(.90,.40),(1.0,.92),(1.06,.98),(.96,1.04),(.86,.95),(0,.86)],fin(12,8),(3,)),WOOD,'#c99a5c',M(s=(r,r*1.35,r)),var=0); [q.add(tube([(math.sin(a)*r*(R_+.02),y*r*1.35,math.cos(a)*r*(R_+.02)) for a in np.linspace(0,TAU,fin(13,8))],.014,4),WOOD,'#a87a44',var=0) for y,R_ in ((.25,.83),(.5,.92),(.75,.97))] if K.LOD==0 else 0
        for j in range(fin(8,5)): a=j*2.4; e=.0 if j==0 else fin(.58,.50); apple(q,(math.cos(a)*r*e,r*1.35*fin(.93,1.02)+(.05 if j==0 else .0)+.02*R(j),math.sin(a)*r*e),r*.36,pick(C[(i*2+goods)%5],j),j) if goods==0 else loaf(q,(math.cos(a)*r*e*fin(1,.7),r*1.35*fin(.93,1.03)+.03*R(j),math.sin(a)*r*e*fin(1,.7)),j,fin(.85,.75))
        k.put(q,M((x,0,z)))
    return k
def stalla(): return stall('#d8503c',0)
def stallb(): return stall('#4a6ca3',1)
def hat(k,m,c,b,s=1.): q=Kit(); q.add(lathe([(.31,0),(.325,.012),(.32,.035),(.185,.045),(.170,.17),(.13,.215),(0,.23)],fin(14,8),(1,4)),PLASTER,c,var=0); q.add(lathe([(.190,.045),(.193,.05),(.186,.10),(.178,.105)],fin(14,8),(0,2)),PLASTER,b,var=0); k.put(q,m@M(s=s))
def sign(k): k.add(lathe([(0,-.03),(.40,-.03),(.42,-.015),(.42,.02),(.40,.035),(0,.035)],fin(20,12),(1,3)),WOOD,'#fbf0da',M((0,2.63,1.40),(HP-.2,0,0)),var=0); k.add(tube([(math.cos(a)*.42,2.63+math.sin(a)*.412,1.415-math.sin(a)*.084) for a in np.linspace(0,TAU,fin(21,12))],.035,6),WOOD,OAKC,var=0)
def shopwear(): # hats on the counter, scarves on a pole behind, a hat on its sign
    k=Kit(); frame_(k,'#7a4fa0'); [hat(k,M((-1.12+i*.74,1.00,.40),(.10,i,0)),c,b,1.05) for i,(c,b) in enumerate((('#7a4fa0','#ffd35c'),('#2f7a4a','#f3e6cf'),('#d8503c','#ffffff'),('#e2bb6a','#46618c')))]
    k.add(tube([(-1.6,2.42,-.74),(1.6,2.42,-.74)],.035,7),WOOD,OAKC,var=0)
    for i,c in enumerate(('#e0503a','#46a0c8','#f2c84b','#7dbb5a','#c98af0')):
        x=(i-2)*.62; f=lambda u,v,o:(x+(u-.5)*.27*(1+.08*v),2.46-v*(.80+.10*R(i)),-.728+(.05*math.sin(v*6+i)+.02*math.sin(u*9+i))*min(1,v*4)+o); a,b=fin(4,2),fin(6,3); k.add(sheet(a,b,lambda u,v:f(u,1-v,.022)),PLASTER,c,var=0); k.add(sheet(a,b,lambda u,v:f(1-u,1-v,.020)),PLASTER,c,var=0); k.add(sheet(a,1,lambda u,v:f(u,.90-v*.07,.026)),PLASTER,'#fff3df',var=0)
    sign(k); hat(k,M((0,2.53,1.47),(-.2+.0,0,0),(1,1.35,.30)),'#7a4fa0','#ffd35c',.86); return k
def shophome(): # lamps and plants on the counter, rolls of cloth and a cushion beside it, a lamp on its sign
    k=Kit(); frame_(k,'#e0803a')
    lampe=lambda m,c,s=1.:(k.add(lathe([(.16,-.01),(.13,.04),(.045,.10),(.05,.18),(.035,.30),(.018,.32),(.018,.50)],fin(10,6),(0,)),WOOD,OAKC,m@M(s=s),var=0),k.add(lathe([(.225,.27),(.235,.28),(.145,.53),(.13,.54),(0,.54)],fin(12,8),(0,2)),PLASTER,c,m@M(s=s),var=0))
    [lampe(M((-1.1+i*.55,.985,.42)),c) for i,c in enumerate(('#ff8f4a','#6fc3e8','#c98af0'))]
    for i in range(2): x=.60+i*.52; k.add(lathe([(.13,0),(.175,.20),(.20,.205),(.20,.25),(.165,.255),(0,.23)],fin(12,8),(2,)),PLASTER,'#c8744a',M((x,1.0,.44)),var=0); Q_.bush(k,M((x,1.27,.44)),.17,.17,.20,30,i*3+2,.075); [Q_.blossom(k,M((x+math.cos(a)*.14,1.38+.05*R(j+i),.44+math.sin(a)*.14),(-.7*math.sin(a),0,0)),['#ff8fa8','#ffd35c'][i],.05) for j,a in enumerate((.4,1.7,2.9))]
    for i,c in enumerate(('#d8503c','#46618c','#e0a93a')): m=M((1.92+i*.26,-.02,.55-.1*i),(.06,0,-.05*i)); k.add(lathe([(.105,0),(.125,.015),(.125,1.22),(.105,1.24),(.05,1.20),(0,1.20)],fin(12,7),(0,2)),PLASTER,c,m,var=0); K.LOD==0 and k.add(lathe([(.129,.80),(.135,.805),(.135,.86),(.129,.865)],12,(0,2)),PLASTER,'#fbf0da',m,var=0)
    k.add(ball(1,fin(14,8),fin(8,4)),PLASTER,'#e8615f',M((-2.12,.30,.70),(0,0,0),(.45,.31,.45)),var=0); k.add(ball(1,6,4),PLAIN,'#ffd35c',M((-2.12,.60,.70),(0,0,0),(.05,.03,.05)),var=0)
    sign(k); q=M((0,2.47,1.47),(-.2,0,0),(1.0,.85,.30)); lampe(q,'#ff8f4a',.85); return k
def cart(): # hay on two wheels, its shafts on the ground
    import farm; was=farm.sh; farm.sh=lambda *a,**o:None; k=farm.cart(); farm.sh=was; HAYC=['#e2b657','#d9a946','#ebc56b','#cf9d42']
    k.bend(lambda V:np.array(V)*np.array([.88,.95,.92])) ; hill=lambda x,z:.80+.58*max(0,(1-(x/1.12)**2))**.6*max(0,(1-(z/.72)**2))**.5
    n=fin(12,7); k.add(sheet(n,fin(8,5),lambda u,v:((u*2-1)*1.06*-1,hill((u*2-1)*1.05,(v*2-1)*.68)+.04*J(round(u*40)+round(v*17)),(v*2-1)*.66)),TILE,'#c9973e',var=0); T=[]
    for i in range(fin(330,90)): # each a few stalks: they lie on it like tiles and stick out at the edge
        a=i*2.39996; r=math.sqrt((i+.5)/fin(330,90)); x,z=math.cos(a)*r*1.06,math.sin(a)*r*.68; y=hill(x,z)+.015; o=unit(np.array([x*.9,.9-.6*r,z*1.5])); t=unit(np.cross(o,(0,1,.2))*J(i)+np.array([J(i*3),-.35-.5*r,J(i*5)])); t=unit(t-o*(t@o)*.86); s=unit(np.cross(o,t))*fin(.028,.06); l=fin(.20,.30)*(.7+.6*R(i)); p=np.array([x,y,z]); e=p+t*l+o*.03; b=p-t*l*.4
        k.add(hard([([b-s*.6,p+s+o*.02,e+s*.2,p-s+o*.02],0),([b-s*.6,p-s+o*.02,e+s*.2,p+s+o*.02],0)]),TILE,pick(HAYC,i*1.7),var=.12)
    k.add(sweep([(-.62,.86,-.10),(-.55,1.75,-.05)],.05,.05,.012,up=(0,0,1)),WOOD,LIGHT,var=0); k.add(tube([(-.72,2.15,-.06),(-.70,1.86,-.05),(-.55,1.76,-.05),(-.40,1.86,-.05),(-.40,2.15,-.05)],.018,5),PLAIN,IRON,var=0); k.add(tube([(-.55,1.72,-.05),(-.55,2.17,-.05)],.018,5),PLAIN,IRON,var=0)
    return k
def bushes(seed,fl): # leaves, each one looking out, over a dark heart
    k=Kit(); m=M((0,.10,0),(0,seed,0)); Q_.bush(k,m,.60,.56,.60,150,seed,.115)
    if fl: [Q_.blossom(k,M((math.sin(a)*.44*math.cos(e)*1.18,.14+.60*math.sin(e)*1.08,math.cos(a)*.44*math.cos(e)*1.18))@M((0,0,0),(0,a,0))@M((0,0,.02),(-e,0,j)),fl[j%3],.085) for j in range(fin(11,7)) for a,e in ((j*2.39996+seed,.35+1.0*R(j*3+seed)),)]
    return k
def busha(): return bushes(1.3,None)
def bushb(): return bushes(3.9,('#ff8fa8','#fff3df','#ff8fa8'))
def log(): # lying, its bark ridged, moss on its back
    k=Kit(); n=fin(9,6); k.add(tube([(-1.1,.20,0),(-.3,.23,.03),(.4,.22,.05),(1.0,.19,0)],.23,n,.20),WOOD,'#8a6548',var=0); [k.add(lathe([(.19 if s<0 else .165,0),(.17 if s<0 else .145,.03),(0,.03)],n,(0,)),WOOD,'#dcb887',M(((1.0,.19,0) if s>0 else (-1.1,.20,0)),(0,0,-s*HP)),var=0) for s in (1,-1)]; k.add(tube([(.3,.36,.05),(.40,.58,.12),(.52,.70,.18)],.07,6,.045),WOOD,'#8a6548',var=0)
    for i in range(fin(34,12)): x=-.95+1.75*R(i*3+1); a=.9*J(i*5+2); k.add(Q_.leaf(fin(.075,.13)*(.8+.5*R(i))),LEAF,pick(['#6f9a45','#7fae4e','#5d8a3f'],i),basis((x,.215+math.cos(a)*fin(.240,.215),math.sin(a)*fin(.240,.215)),*(lambda z:(lambda x_:(x_,np.cross(z,x_),z))(unit(np.cross((J(i),.1,J(i+4)),z))))(unit(np.array([.2*J(i),math.cos(a),math.sin(a)])))),var=.08)
    return k
GREY=['#a58d74','#b0977c']
def stake(): k=Kit(); k.add(sweep([(0,-.42,0),(.012,.5,.006),(0,.98,0)],.175,.165,.036,up=(0,0,1),wide=lambda t:1.06-.12*t),WOOD,GREY[0],var=0); k.add(lathe([(.112,.965),(.03,1.075),(0,1.08)],4,(1,),PI/4,PI/4+TAU),WOOD,GREY[1],var=0); return k
def tall(): k=Kit(); k.add(sweep([(0,-.42,0),(0,.7,0),(0,1.52,0)],.28,.28,.050,up=(0,0,1)),WOOD,GREY[0],var=0); k.add(sweep([(0,1.50,0),(0,1.57,0)],.35,.35,.030,up=(0,0,1)),WOOD,GREY[1],var=0); k.add(lathe([(.215,1.57),(.03,1.74),(0,1.75)],4,(1,),PI/4,PI/4+TAU),WOOD,GREY[1],var=0); return k
def bar(): k=Kit(); k.add(sweep([(0,0,0),(0,.012,.33),(0,-.012,.68),(0,0,1)],.135,.075,.026,up=(1,0,0)),WOOD,GREY[1],var=0); return k # 1 long along z, from post to post
def leaf_(): # one leaf of a gate, 2.1 long along z, hung at 0
    k=Kit(); [k.add(sweep([(0,y,0),(0,y,2.08)],.125,.075,.022,up=(1,0,0)),WOOD,GREY[1],var=.06) for y in (.28,.70,1.12)]; k.add(sweep([(.01,.28,.10),(.01,1.12,1.96)],.10,.055,.018,up=(1,0,0)),WOOD,GREY[0],var=0); [k.add(box(.095,1.02,.10,.022),WOOD,GREY[0],M((0,.70,z)),var=0) for z in (.08,2.02)]
    if K.LOD==0: [k.add(slab([(0,-.035),(.40,-.012),(.40,.012),(0,.035)],.018,.006),PLAIN,IRON,M((.042,y,.46),(0,HP,0)),var=0) for y in (.28,1.12)]
    return k
# the noticeboard (29 Dec 2026, the owner: "a noticeboard that also gets like an indicator on the top of it when there's a new task"): two thick posts on stone feet, a tiled roof, broad planks in a frame,
# cards pinned on it, a shelf with a stamp and its pad, a red letter box at its side. Front +z, 2.3 m wide, 2.75 m high. What the cards say is jobs.js
RED,CREAM='#c8433a','#fbf0da'
def note(k,x,y,w,h,a,col,seed,pin='#d8443c',head='#8a5e3a',seal=None): # a thick sheet, its lower corner lifted, a pin, a heading, lines of writing as broad strokes, a shell's round mark
    m=M((x,y,.060+.004*(seed%3)),(-.03,0,a)); q=Kit(); W,H=w/2,h/2
    q.add(slab([(-W,-H),(W-.07,-H),(W,-H+.07),(W,H),(-W,H)],.020,.006),PLASTER,col,var=0)
    q.add(hard([([(W-.07,-H,.022),(W,-H+.07,.022),(W-.075,-H+.075,.050)],0)]),PLASTER,'#e6d3a8',var=0)
    if K.LOD==0:
        z=.0225; bar=lambda x0,x1,y0,t,c:q.add(hard([([(x0,y0,z),(x1,y0+.004,z),(x1-.006,y0+t,z),(x0+.006,y0+t+.003,z)],0)]),PLASTER,c,var=0)
        bar(-W*.70,W*.62,H*.42,h*.115,head); n=3 if h>.42 else 2
        for i in range(n): bar(-W*.70,W*(.72-.22*R(seed*3+i)),H*(.05-.36*i)-.0,max(h*.045,.021),'#cbb489')
        q.add(lathe([(w*.12,0),(w*.12,.008),(0,.012)],10),PLASTER,seal or '#f0c24a',M((W*.50,-H*.56,z-.004),(HP,0,0)),var=0)
    q.add(ball(.026,9,5) if K.LOD==0 else ball(.026,6,4),PLAIN,pin,M((0,H-.045,.030)),var=0); k.put(q,m)
def board():
    k=Kit()
    for s in (1,-1): # feet of set stone, posts of one thick timber with braces under the roof
        k.add(box(.50,.30,.50,.06),STONE,pick(c0.stone,s+3),M((s*1.02,.10,0),(0,.05*s,0)),var=.08); k.add(box(.40,.12,.40,.04),STONE,'#cbbfae',M((s*1.02,.30,0),(0,-.09*s,0)),var=.06)
        k.add(sweep([(s*1.03,.30,0),(s*1.01,1.3,0),(s*1.03,2.46,0)],.21,.21,.040,up=(0,0,1),wide=lambda t:1.12-.16*t),WOOD,OAKC,var=0)
        for z in (1,-1): k.add(sweep([(s*1.03,1.98,z*.04),(s*1.03,2.16,z*.16),(s*1.03,2.34,z*.36)],.10,.10,.022,up=(1,0,0)),WOOD,DARK,var=0)
        for y in (.98,2.02): k.add(tube([(s*1.02+math.cos(a)*.128,y,math.sin(a)*.128) for a in np.linspace(0,TAU,fin(9,7))],.018,4),PLAIN,IRON,var=0)
    for z in (1,-1): k.add(sweep([(-1.30,2.42,z*.33),(1.30,2.42,z*.33)],.10,.10,.022,up=(0,1,0)),WOOD,DARK,var=0)
    n=5; y0,y1=.86,2.12 # broad planks, each its own height
    for i in range(n):
        a=y0+(y1-y0)*i/n; b=y0+(y1-y0)*(i+1)/n; k.add(box(1.86,b-a-.012,.085,.022),WOOD,pick(['#c9a06a','#bf9460','#d2aa74'],i*2.7),M((0,(a+b)/2,.0),(0,0,.006*J(i+2))),var=.09)
    k.add(box(1.80,1.24,.03,.006),WOOD,'#7a5638',M((0,1.49,-.045)),var=0) # behind the planks: no sky between them
    for y,h in ((.83,.13),(2.15,.13)): k.add(box(1.98,h,.17,.034),WOOD,DARK,M((0,y,.01)),var=0)
    for s in (1,-1): k.add(box(.11,1.30,.15,.030),WOOD,DARK,M((s*.885,1.49,.01)),var=0)
    C=[(-.60,1.72,.40,.52,.05,CREAM,1,'#d8443c','#b9553f',None),(-.13,1.75,.38,.46,-.04,'#fff6df',2,'#3d78b8','#46618c',None),(.31,1.70,.40,.50,.035,'#fdf3d6',3,'#d8443c','#5b7f3a',None),(.655,1.80,.24,.30,-.07,'#dfeaf2',6,'#e8b13a','#46618c','#8fb3d8'),
       (-.40,1.19,.62,.40,-.02,'#ffeec2',4,'#e8b13a','#a8693a','#e8b13a'),(.36,1.17,.60,.42,.03,'#eaf1dc',5,'#3d78b8','#5b7f3a','#7fae5a')]
    for c in C: note(k,*c)
    # the shelf: stamp, pad, letters
    k.add(box(1.96,.055,.34,.018),WOOD,LIGHT,M((0,.725,.19)),var=.05)
    for s in (1,-1): k.add(slab([(0,0),(.24,.22),(0,.22)][::1],.07,.014),WOOD,DARK,M((s*.72-.035*1,.485,.07),(0,-HP,0)),var=0)
    p=Kit(); p.add(lathe([(.075,0),(.080,.03),(.070,.055),(.030,.075),(.026,.13),(.046,.165),(.044,.20),(0,.222)],fin(12,7),(1,2)),WOOD,'#7d3b2c',var=0); p.add(lathe([(.070,-.016),(.074,-.012),(.074,.004)],fin(12,7)),PLAIN,RED,var=0); k.put(p,M((.46,.770,.21),(0,0,0),(1.15,)*3))
    k.add(box(.22,.045,.17,.012),PLAIN,IRON,M((.70,.775,.21),(0,.12,0)),var=0); k.add(box(.17,.02,.12,.006),PLASTER,RED,M((.70,.800,.21),(0,.12,0)),var=0)
    for i,(x,c) in enumerate(((-.62,CREAM),(-.60,'#cfe6f7'),(-.63,'#ffe2a8'))): k.add(box(.27,.018,.19,.005),PLASTER,c,M((x,.762+.019*i,.20),(0,.2*(i-1),0)),var=0)
    # the letter box at its side, red, where a finished card is posted
    b=Kit(); b.add(box(.30,.36,.24,.04),PLASTER,RED,M((0,0,0)),var=0); b.add(lathe([(0,-.18),(.160,-.18),(.175,-.165),(.175,.165),(.160,.18),(0,.18)],fin(12,8)),PLASTER,'#b23a32',M((0,.165,0),(0,0,HP),(.85,1,.72)),var=0); b.add(box(.19,.030,.02,.006),PLAIN,'#4a1d1a',M((0,.075,.122)),var=0); b.add(box(.23,.018,.045,.006),PLASTER,CREAM,M((0,.105,.128),(.4,0,0)),var=0); b.add(box(.15,.10,.012,.004),PLASTER,CREAM,M((0,-.055,.122)),var=0); k.put(b,M((1.30,1.22,.03),(0,.0,0)))
    k.add(sweep([(1.08,1.02,.02),(1.30,1.02,.02)],.10,.08,.018,up=(0,0,1)),WOOD,DARK,var=0)
    # the roof
    v=Q_.Roof(2.16,.62,2.40,.52,over=.26,side=.26,sag=.05,curve=1.06); q=Kit(); v.tiles(q,c0,3,fin(3,2),.36); v.boards(q,c0,t=.09,h=.20,curl=.06); v.ridge(q,c0,5,fin(6,4),.10); k.put(q)
    # a sprig of wattle and a small lantern: somebody looks after it
    return k
NAMES=['fountain','well','stalla','stallb','shopwear','shophome','cart','busha','bushb','log','stake','tall','bar','leaf','board']
def made(name,l): K.lod(l); return build(globals()['leaf_' if name=='leaf' else name](),cull=True,rays=32)
if __name__=='__main__': d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],K.LOD,len(d['P']),'points',len(d['F']),'triangles'); save(d,sys.argv[2])
