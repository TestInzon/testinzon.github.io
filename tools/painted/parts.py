"""parts.py : what every house of the village is made of: roofs of single tiles, timbers, set stones, windows, doors, chimneys (chunky.py is the workshop)."""
from chunky import *
import chunky as K
class Col: # a house's few colours: quiet ones, and one strong accent
    def __init__(s,**o): s.wall='#f7e1b8'; s.wood='#8a5a3a'; s.dark='#5d3b29'; s.roof=['#6d78a6','#7682ae','#626d9b','#808bb5']; s.stone=['#b9ada0','#a99c92','#c6bbab','#9d938d']; s.joint='#75675f'; s.accent='#f0a030'; s.iron='#3c3a44'; s.__dict__.update(o)
def pick(L,n): return L[int(R(n)*len(L))%len(L)]
def tile(w,l,th,c=.028,back=False): # one roof tile: lower corners round, thicker below; its upper edge at y=0, it hangs down -y, looks to +z
    if K.LOD: a,b=th*.35,th; x=w/2-.004; y=-l; return hard([([(-x,y,b),(x,y,b),(x*.97,0,a),(-x*.97,0,a)],0),([(-x,y,0),(x,y,0),(x,y,b),(-x,y,b)],.8)])
    q=w*.20; P=[(-w/2,-l+q),(-w/2+q*.8,-l),(w/2-q*.8,-l),(w/2,-l+q),(w/2*.97,0),(-w/2*.97,0)]; V,F,E=slab(P,th,c); keep=[i for i,f in enumerate(F) if not all(abs(V[v][1])<c*1.05 for v in f)]; V=V.copy(); V[:,2]*=np.clip(.35+.65*(-V[:,1]/l),.35,1); F,E=F[keep],E[keep]
    if back: F=np.concatenate([F,[(12,12+i+1,12+i) for i in range(1,5)]]); E=np.concatenate([E,np.zeros(4)]) # the row at the eave is seen from below
    return V,F,E
class Roof:
    """a pitched roof, ridge along x, its foot at height he over the wall's face: steep above, flatter at the eave, its middle sunk, its ends turned up a little"""
    def __init__(s,L,D,he,rh,over=.42,side=.42,flare=.34,sag=.13,curve=1.35,wide=.05): s.__dict__.update(L=L,D=D,he=he,rh=rh,half=D/2+over,X=L/2+side,flare=flare,sag=sag,curve=curve,wide=wide,over=over)
    def y(s,v): v=min(1,max(0,v)); return s.rh*(1-v)**s.curve+s.flare*v*v*(1-v)*0-.0
    def at(s,u,v,k=1): return np.array([u*(s.X+s.wide*v),s.he-s.drop()+s.y(v)*(1+s.drop()/s.rh)-s.sag*(1-u*u)*(1-.75*v),k*s.half*v])
    def drop(s): return s.over*.42
    def nor(s,u,v,k): a,b=s.at(u,max(0,v-.03),k),s.at(u,min(1,v+.03),k); t=unit(b-a); x=np.array([1.,0,0]); n=np.cross(t,x); return n if n[1]>0 else -n
    def under(s,z,x=0): return s.at(x/s.X,min(1,abs(z)/s.half))[1]-.09 # the height of its underside over a place
    def tiles(s,kit,c,seed,n=None,w=.40,skip=None,sides=(1,-1),k0=1.):
        if K.LOD==2: # whole rows, each lying on the next
            n=max(3,round((n or 6)*.6))
            for k in sides:
                for j in range(n):
                    L=[]
                    for i in range(4):
                        a,b=-1+i/2,-.5+i/2; q=[s.at(u,v,k)+s.nor(u,min(1,v),k)*o for u,v,o in ((a,j/n,.01),(a,min(1,(j+1)/n),.10),(b,min(1,(j+1)/n),.10),(b,j/n,.01))]; low=[q[1]-s.nor(a,1,k)*.09,q[2]-s.nor(b,1,k)*.09]; L+=[(q if k>0 else q[::-1],0),(([q[1],low[0],low[1],q[2]]) if k>0 else [q[2],low[1],low[0],q[1]],.8)]
                    kit.add(hard(L),TILE,pick(c.roof,seed+j*3.3+k),var=.10)
                g=sheet(6,8,lambda a,b:s.at(-1+2*a,b,k)-np.array([0,.05,0])); g=g if np.cross(g[0][g[1][0][1]]-g[0][g[1][0][0]],g[0][g[1][0][2]]-g[0][g[1][0][0]])[1]<0 else flip(g); kit.add(g,WOOD,c.dark,var=0)
            return
        l=np.linalg.norm(s.at(0,1)-s.at(0,0)); n=n or max(3,round(l/.40)); 
        for k in sides:
            for j in range(n):
                v0,v1=j/n,min(1.012,(j+1)/n+.045); m=max(2,round(2*(s.X)/w)); off=.5 if j%2 else 0
                for i in range(m+(1 if off else 0)):
                    a=max(-1.,-1+2*(i-off)/m); b=min(1.,-1+2*(i+1-off)/m); u=(a+b)/2; q=seed+i*3.1+j*17.3+k; 
                    if b-a<.25/m: continue
                    if skip and skip(u,(v0+v1)/2,k): continue
                    v1_=v1+.018*J(q); p=s.at(u,v0,k); e=s.at(u,min(1,v1_),k); e=e+(e-p)*max(0,v1_-1)/max(1e-6,v1_-v0); L_=np.linalg.norm(e-p); y=unit(p-e); x=np.array([1.,0,0]); x=unit(x-y*(x@y)); x=x if k>0 else -x; z=np.cross(x,y); W=(b-a)*(s.X+s.wide*v0)-.012; o=p+z*(.045+.012*R(q+1)); mt=basis(o,x,y,z)@M((0,0,0),(-.035-.02*R(q+2),.012*J(q+3),.022*J(q+4)))
                    kit.add(tile(W,L_,.075+.022*R(q+5),back=j==n-1),TILE,pick(c.roof,q+6),mt,var=.10,lod=1)
                    # a chip or a lighter one here and there
            g=sheet(6,8,lambda a,b:s.at(-1+2*a,b,k)+np.array([0,.012,0])); kit.add(g if k<0 and False else (g if np.cross(g[0][g[1][0][1]]-g[0][g[1][0][0]],g[0][g[1][0][2]]-g[0][g[1][0][0]])[1]>0 else flip(g)),TILE,c.roof[2],var=0) # under the tiles
            g=sheet(8,8,lambda a,b:s.at(-1+2*a,b,k)-np.array([0,.05,0])); g=g if np.cross(g[0][g[1][0][1]]-g[0][g[1][0][0]],g[0][g[1][0][2]]-g[0][g[1][0][0]])[1]<0 else flip(g); kit.add(g,WOOD,c.dark,var=0)
    def boards(s,kit,c,ends=(1,-1),t=.13,h=.30,curl=.10): # thick boards along the open ends, swept up at the foot; they meet under a cap at the top
        for e in ends:
            for k in (1,-1):
                V_=np.linspace(0,1.045,9); P=[]
                for v in V_: p=s.at(e,min(1,v),k); p=p+(s.at(e,1,k)-s.at(e,.95,k))*max(0,v-1)/.05; P.append(p+np.array([e*t*.42,-.035+(curl*max(0,v-.85)/.2),0]))
                kit.add(sweep(P,h,t,.032,up=(e,0,0),wide=lambda q:.92+.16*q),WOOD,c.wood,var=.05)
        for k in (1,-1): # the board across the eave
            P=[s.at(u,1,k)-np.array([0,.055,-k*-.02]) for u in np.linspace(-1,1,7)]; kit.add(sweep(P,.14,.10,.022,up=(0,0,k)),WOOD,c.dark)
    def ridge(s,kit,c,seed,n=9,r=.155): # round caps, one over the next
        n=max(2,(n,n//2,2)[K.LOD])
        for i in range(n):
            a,b=-1.02+2.04*i/n,-1.02+2.04*(i+1.22)/n; b=min(b,1.03); P=[s.at(u,0)+np.array([0,.005+.018*q,0]) for u,q in ((a,1),(b,0))]; x=unit(P[1]-P[0]); z=unit(np.cross(x,(0,1,0))); y=np.cross(z,x); l=np.linalg.norm(P[1]-P[0]); V=[];E=[];F=[]; m=(7,5,4)[K.LOD]; A=np.linspace(-.28,PI+.28,m); R0=r*(1+.06*J(seed+i))
            for x_,q in ((0,.86),(.03,1.),(l-.03,.93),(l,.80)): V+=[(x_,math.sin(t)*R0*q,math.cos(t)*R0*q*1.12) for t in A]
            for j in range(3):
                for t in range(m-1): g=j*m+t; F+=[(g,g+m,g+m+1),(g,g+m+1,g+1)]; E+=[1 if j!=1 else 0]*2
            V=np.array(V); f=np.array(F); nn=np.cross(V[f[2*m][1]]-V[f[2*m][0]],V[f[2*m][2]]-V[f[2*m][0]]); f=f if nn[1]*1>0 or True else f; mid=V[f].mean(1); n_=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]); out=(n_*np.stack([0*mid[:,0],mid[:,1],mid[:,2]],1)).sum(1).sum(); f=f if out>0 else f[:,::-1]; kit.add((V,f,np.array(E)),TILE,pick(c.roof,seed+i*2.2),basis(P[0],x,y,z),var=.10)
def timber(kit,m,P,t,c,seed,d=.15,out=.085,col=None): # a post or beam on a wall: P in the wall's own x, y; m puts the wall in its place
    P=[(x,y,out-d/2) for x,y in P]; a=t*(1+.10*J(seed)); kit.add(sweep(P,a,d,.028,up=(0,0,1),wide=lambda q:1+.07*J(seed+round(q*4))),WOOD,col or c.wood,m,var=.10)
def smoothly(P,n): # a few points into a soft bow
    P=[np.array(p,float) for p in P]; o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for s in range(n): t=s/n; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[P[-1]]
def stones(kit,m,w,h,c,seed,rows=2,d=.13,y0=0,mean=.42): # set stones over a darker bed: rows that wander, every stone its own shape
    if K.LOD==2: kit.add(sheet(4,2,lambda u,v:((u-.5)*w,y0+v*h,d)),STONE,c.stone[1],m,var=0); return
    kit.add(sheet(max(2,int(w/.5)),2,lambda u,v:((u-.5)*w,y0+v*h,0)),STONE,c.joint,m,var=0); G=[0]+[(i+1)/rows+.10*J(seed+i) for i in range(rows-1)]+[1]
    for j in range(rows):
        x=-w/2; i=0; a,b=y0+h*G[j],y0+h*G[j+1]
        while x<w/2-.05:
            q=seed*7+j*31+i*3.7; s=mean*(.62+.85*R(q)); s=w/2-x if w/2-(x+s)<mean*.45 else s; x0,x1=x+.014,x+s-.014; hh=b-a-.028; k=lambda n:.030*J(q+n)
            r=min(.11,hh*.30,(x1-x0)*.28); A,B=a+.014,b-.014; P=[(x0,A+r*(1+k(1)*6)),(x0+r*(1+k(2)*6),A+k(3)*.5),(x1-r*(1+k(4)*6),A+k(5)*.5),(x1,A+r),(x1,B-r*(1+k(6)*6)),(x1-r,B),(x0+r*(1+k(7)*6),B),(x0,B-r)]
            if K.LOD: P=[(x0,A+.02*J(q+1)),(x1,A+.02*J(q+2)),(x1,B+.02*J(q+3)),(x0,B+.02*J(q+4))]
            kit.add(slab(P,d*(.72+.45*R(q+9)),.036,.012),STONE,pick(c.stone,q+8),m,var=.10); x+=s; i+=1
def quoins(kit,x,z,y0,y1,c,seed,sx,sz): # big corner stones, long and short in turn
    y=y0; i=0
    while y<y1-.12:
        q=seed+i*2.3; h=min(.30+.12*R(q),y1-y); h=y1-y if y1-y-h<.16 else h; a,b=(.44,.30) if i%2 else (.30,.44); a+=.07*J(q+1); b+=.07*J(q+2); kit.add(box(a,h-.022,b,.042),STONE,pick(c.stone,q+3),M((x-sx*(a/2-.075),y+h/2,z-sz*(b/2-.075)),(0,.03*J(q+4),0)),var=.08); y+=h; i+=1
def pane(kit,m,P,c,seed): # glass: the sky above in it, the room's warm light below
    P=np.array(P,float); n=len(P); y0,y1=P[:,1].min(),P[:,1].max(); mid=P.mean(0); V=[(*p,0) for p in P]+[(*mid,0)]; f=lambda y:hexc('#2f3f57')+(hexc('#86b2cf')-hexc('#2f3f57'))*np.clip((y-y0)/(y1-y0),0,1)[...,None]**1.4; V=np.array(V); kit.add((V,np.array([(i,(i+1)%n,n) for i in range(n)]),np.zeros(n)),GLASS,f(V[:,1]),m,var=0)
def window(kit,m,w,h,c,seed,round_=0,bars=(1,1),sill=1,shut=0,box_=0,frame=None,head=1):
    """its middle at 0,0. round_: how much its head rises (h: the whole height). A thick frame, real bars, a sill one could put a pie on"""
    fr=frame or c.wood; k=Kit(); t=.13; r=round_
    if r>=w/2 and abs(h-w)<.02: P=[(math.sin(-a)*w/2*-1,-math.cos(a)*w/2) for a in np.linspace(0,TAU,17)[:-1]]; P=P if tri_left(P) else P[::-1]; ring_=[(x,y) for x,y in P]; closed=True
    elif r: P=[(x,y-h/2) for x,y in arc(w,h,r,9)]; ring_=P; closed=True
    else: P=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]; ring_=P; closed=True
    pane(k,M((0,0,.02)),P,c,seed)
    if closed and (r or 0): # one bent frame all round
        q=np.array(ring_); n=len(q); o=inset(q,-t*.5); L=[(*p,.05) for p in o]; L=L+[L[0],L[1]]; s=sweep(L,t,.17,.030,up=(0,0,1),caps=False); k.add(s,WOOD if not frame else STONE,fr,var=.05)
    else:
        for s in (1,-1): k.add(box(t,h+.06,.17,.030,False),WOOD,fr,M((s*(w/2+t*.42),0,.05),(0,0,.012*J(seed+s))),var=.08)
        if head: k.add(sweep([(-w/2-.24,h/2+.055,.06),(0,h/2+.085+.02*R(seed),.06),(w/2+.24,h/2+.055,.06)],.16,.22,.032),WOOD,fr,var=.08)
    if sill: k.add(box(w+.40,.105,.32,.034),WOOD if not frame else STONE,fr if not frame else c.stone[2],M((0,-h/2-.07,.11),(.05,0,.008*J(seed))),var=.05)
    b=.042; top=h/2
    for i in range(1,bars[0]+1): x=(i/(bars[0]+1)-.5)*w; k.add(box(b,h-.02 if not r else 2*min(h/2,math.sqrt(max(0,(w/2)**2-x*x))+h/2-w/2 if abs(h-w)>.02 else math.sqrt((w/2)**2-x*x)),.06,.012,False),WOOD,c.accent if not frame else c.dark,M((x,0,.045)),var=0)
    for i in range(1,bars[1]+1): y=(i/(bars[1]+1)-.5)*h; k.add(box(w-.02,b,.055,.012,False),WOOD,c.accent if not frame else c.dark,M((0,y,.045)),var=0)
    if shut:
        sw=w*.50
        for s in (1,-1): # boards with a cross piece, one stands further open than the other
            q=M((s*(w/2+t*.9),0,.07),(0,-s*(.12+.34*R(seed+s)),0))@M((s*sw/2,0,.0)); 
            for i in range(3): k.add(box(sw/3-.008,h+.05+.02*J(seed+i+s*5),.05,.016),WOOD,c.accent,q@M(((i-1)*sw/3,0,0)),var=.10)
            for y in (.30,-.30): k.add(box(sw*.92,.085,.04,.014,False),WOOD,c.accent,q@M((0,y*h,.040)),var=.12)
    if box_: # a trough with flowers that lean over its edge
        bw=w+.26; k.add(box(bw,.22,.28,.034),WOOD,c.wood,M((0,-h/2-.26,.20)),var=.06); [k.add(sweep([(s*bw*.34,-h/2-.62,.03),(s*bw*.34,-h/2-.46,.10),(s*bw*.34,-h/2-.37,.26)],.08,.08,.018,up=(1,0,0)),WOOD,c.dark) for s in (1,-1)]
        bush(k,M((0,-h/2-.17,.21)),bw/2-.02,.17,.20,int(34*bw),seed+3)
        F0=['#f0708e','#ffffff','#f7c2cf','#e8506e']; [blossom(k,M(((i-4)/9.2*bw,-h/2+.03+.07*R(seed+i*2),.27+.09*(i%2)),(-.5+.3*J(i),.5*J(i+3),i)),F0[(i*2+int(seed))%4],.075) for i in range(9)]
    kit.put(k,m)
def tri_left(P): P=np.array(P); return sum(P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1] for i in range(len(P)))>0
def blossom(kit,m,col,r=.06): # five petals and a heart
    if K.LOD==2: return
    if K.LOD: kit.add(hard([([(0,0,.0),(math.cos(a-.5)*r*1.05,math.sin(a-.5)*r*1.05,.015),(math.cos(a+.5)*r*1.05,math.sin(a+.5)*r*1.05,.015)],0) for a in np.linspace(0,TAU,6)[:-1]]),PLAIN,col,m,var=.05); return
    V=[(0,0,.0)]; F=[]
    for i in range(5): a=i*TAU/5; V+=[(math.cos(a-.42)*r*.8,math.sin(a-.42)*r*.8,.012),(math.cos(a)*r*1.15,math.sin(a)*r*1.15,.02),(math.cos(a+.42)*r*.8,math.sin(a+.42)*r*.8,.012)]; b=1+i*3; F+=[(0,b,b+1),(0,b+1,b+2)]
    kit.add((np.array(V),np.array(F),np.zeros(len(F))),PLAIN,col,m,var=.05); kit.add((np.array([(math.cos(a)*r*.32,math.sin(a)*r*.32,.018) for a in np.linspace(0,TAU,7)[:-1]]+[(0,0,.035)]),np.array([(i,(i+1)%6,6) for i in range(6)]),np.zeros(6)),PLAIN,'#f6c445',m,var=0)
def door(kit,m,w,h,c,seed,rise=None): # a round head, a thick frame of bent timber on stone feet, broad boards, long hinges, a ring, a small round window
    k=Kit(); r=rise or w/2; O=arc(w,h,r,13); n=5 if K.LOD<2 else 1
    k.add(slab(arc(w,h,r,13),.05,.004),WOOD,c.dark,var=0)
    for i in range(n): # boards, each cut to the arch
        x0,x1=(i/n-.5)*w+.007,((i+1)/n-.5)*w-.007; top=lambda x:h-r+r*math.sqrt(max(0,1-(2*x/w)**2))-.015; P=[(x0,.02),(x1,.02)]+[(x,top(x)) for x in np.linspace(x1,x0,4)]; k.add(slab(P,.05+.014*R(seed+i),.018),WOOD,c.accent,M((0,0,.045)),var=.10)
    t=.19; L=[(*p,.06) for p in inset(np.array(O),-t*.46)[2:]]; L=[(w/2+t*.46,.0,.06)]+L+[(-w/2-t*.46,.0,.06)]; k.add(sweep(L,t,.26,.040,up=(0,0,1)),WOOD,c.wood,var=.03)
    for s in (1,-1): k.add(box(t+.13,.42,.36,.045),STONE,c.stone[0],M((s*(w/2+t*.46),.19,.07),(0,.03*s,0)),var=.08)
    k.add(slab([(-.11,-.20),(.11,-.20),(.17,.17),(-.17,.17)],.13,.035),STONE,c.stone[2],M((0,h+t*.45,.12)),var=.04) # the stone that closes the arch
    for y in (.46,h-r-.02): # hinges like a leaf
        P=[(-w*.46,y-.05),(-w*.02,y-.042),(w*.12,y-.085),(w*.27,y),(w*.12,y+.085),(-w*.02,y+.042),(-w*.46,y+.05)]; k.add(slab(P,.028,.010),PLAIN,c.iron,M((0,0,.106)),var=0); [k.add(ball(.022,6,4),PLAIN,'#6a6672',M((x*w,y,.138),(0,0,0),(1,1,.6)),var=0) for x in (-.38,-.16)]
    y=h-r+.17; R_=.155; q=np.linspace(0,TAU,13)[:-1]; pane(k,M((.0,y,.125)),[(math.cos(a)*R_,math.sin(a)*R_) for a in q],c,seed); L=[(math.cos(a)*(R_+.02),y+math.sin(a)*(R_+.02),.13) for a in np.linspace(0,TAU+TAU/12,14)]; k.add(sweep(L,.075,.09,.022,up=(0,0,1),caps=False),WOOD,c.wood,var=0); [k.add(box(*b,.045,.010,False),WOOD,c.wood,M((0,y,.14)),var=0) for b in ((.035,.30),(.30,.035))]
    k.add(slab([(math.cos(a)*.062,math.sin(a)*.075) for a in np.linspace(0,TAU,9)[:-1]],.024,.008),PLAIN,'#c98f2c',M((w*.34,h*.46,.115)),var=0); k.add(tube([(w*.34+math.cos(a)*.055,h*.44+math.sin(a)*.065-.02,.155) for a in np.linspace(HP-.5,-PI-HP+.5,9)],.015,6),PLAIN,'#e6b34a',var=0)
    kit.put(k,m)
def lantern(kit,m,c,k=1.): # on a bent iron arm
    q=Kit(); q.add(tube(smoothly([(0,0,.02),(0,.20,.10),(0,.24,.30),(0,.14,.36)],3),.020,6),PLAIN,c.iron,var=0); q.add(box(.10,.22,.03,.012),PLAIN,c.iron,M((0,.03,.02)),var=0); q.add(lathe([(.03,-.22),(.085,-.20),(.10,-.17),(.115,.02)],6,(0,1)),GLASS,'#ffd27a',M((0,.06,.36)),var=0,glow=1); q.add(lathe([(.15,.0),(.155,.03),(.05,.12),(0,.15)],6,(0,)),PLAIN,c.iron,M((0,.07,.36)),var=0); q.add(lathe([(0,-.24),(.07,-.235),(.11,-.20),(.11,-.17)],6,(1,)),PLAIN,c.iron,M((0,.06,.36)),var=0); [q.add(tube([(math.sin(a)*.098,-.12,.36+math.cos(a)*.098),(math.sin(a)*.118,.08,.36+math.cos(a)*.118)],.010,4),PLAIN,c.iron,var=0) for a in np.linspace(0,TAU,7)[:-1]+TAU/12]; kit.put(q,m@M(s=k))
def barrel(kit,m,c,r=.31,h=.74):
    n=12 if K.LOD<1 else 7; q=Kit(); [q.add((lambda s:s)(sheet(1,4,lambda u,v,a=i:(lambda R_,t:(math.sin(t)*R_,v*h,math.cos(t)*R_))(r*(.80+.22*math.sin(PI*(.12+.76*v))),(a+u*.94)*TAU/n))),WOOD,'#9a6841',var=.16) for i in range(n)]; q.add(lathe([(r*.80,0),(r*.80,h-.05),(0,h-.05)],n),WOOD,'#5b3b27',var=0); q.add(lathe([(r*.93,h-.03),(r*.91,h+.012),(r*.80,h+.012),(r*.80,h-.05)],n,(1,)),WOOD,'#9a6841',var=0); [q.add(lathe([(r*k-.0,y),(r*k+.022,y+.006),(r*k2+.022,y+.064),(r*k2,y+.07)],n,(0,2)),PLAIN,c.iron,var=0) for y,k,k2 in ((.12,.945,.985),(h-.20,.985,.945))]; kit.put(q,m)
def ivy(kit,P,seed,n,spread=.34,r=.13): # leaves in a drift along a line P(t) -> (point, outward)
    n=int(n*(1,.5,.25)[K.LOD]); r*=(1,1.35,1.9)[K.LOD]
    for i in range(n):
        t=(i+.5)/n; p,o=P(t); q=seed+i*1.7; s=unit(np.cross(o,(0,1,0))); a=p+s*spread*J(q)*(1-.4*t)+np.array([0,.12*J(q+1),0])+o*(.05+.07*R(q+2)); y=unit(np.array([0,-1.,0])+o*.55+s*.5*J(q+3)); z=unit(o+np.array([0,.55,0])+s*.35*J(q+4)); x=unit(np.cross(y,z)); z=np.cross(x,y); k=r*(.75+.6*R(q+5))
        if K.LOD: kit.add(leaf(k),LEAF,['#5d8f41','#4c7d3b','#77a84a','#8bb653'][int(R(q+6)*4)],basis(a,x,y,z),var=.10); (R(q+7)>.80 and blossom(kit,basis(a+o*.07,x,y,z),['#f58aa4','#fbd0da','#ffffff'][i%3],.09)); continue
        L=[(0,-.9),(.62,-.55),(.80,.05),(.36,.62),(0,1.05),(-.36,.62),(-.80,.05),(-.62,-.55)]; V=[(u*k,v*k,-.10*k*(u*u+v*v)) for u,v in L]+[(0,0,.10*k)]; kit.add((np.array(V),np.array([(j,(j+1)%8,8) for j in range(8)]),np.zeros(8)),LEAF,['#5d8f41','#4c7d3b','#77a84a','#8bb653'][int(R(q+6)*4)],basis(a,x,y,z),var=.10)
        if R(q+7)>.80: blossom(kit,basis(a+o*.07,x,y,z),['#f58aa4','#fbd0da','#ffffff'][i%3],.075)

def leaf(k): # one leaf, a little cupped, its tip at -y, looking to +z
    if K.LOD: return hard([([(0,-1.05*k,-.1*k),(.62*k,-.1*k,.04*k),(0,.8*k,-.06*k),(-.62*k,-.1*k,.04*k)],0)])
    L=[(0,-1.05),(.60,-.45),(.66,.22),(0,.80),(-.66,.22),(-.60,-.45)]; return np.array([(u*k,v*k,-.16*k*(u*u+v*v)) for u,v in L]+[(0,-.05*k,.10*k)]),np.array([(j,(j+1)%6,6) for j in range(6)]),np.zeros(6)
def bush(kit,m,rx,rz,ry,n,seed,r=.105,col=('#4f8339','#649a42','#7fb04e','#8fbd57')): # leaves over a dark heart, every one looking out; those at the edge hang over
    n=int(n*(1,.45,0)[K.LOD]); r*=(1,1.45,1)[K.LOD]
    q=Kit(); q.add(lathe([(.86,-.25),(.92,.25),(.62,.62),(0,.80)],8),LEAF,'#2f5a2c' if K.LOD<2 else col[1],M(s=(rx,ry,rz)),var=0)
    for i in range(n):
        a=i*2.39996+seed; v=(i+.5)/n; e=math.acos(1-v*1.12); d=np.array([math.sin(a)*math.sin(e),math.cos(e),math.cos(a)*math.sin(e)]); p=d*np.array([rx,ry,rz])*(1+.10*J(seed+i)); o=unit(d/np.array([rx,ry,rz])+np.array([0,1.2,0])); y=unit(np.array([0,1.,0])-d*np.array([1.4,0,1.4])+.35*np.array([J(seed+i*2),0,J(seed+i*3)])); x=unit(np.cross(y,o)); z=np.cross(x,y); q.add(leaf(r*(.80+.45*R(seed+i*5))),LEAF,col[int(R(seed+i*7)*4)],basis(p,x,y,z),var=.10)
    kit.put(q,m)
