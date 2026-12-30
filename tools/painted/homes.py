"""homes.py : the village's Australian houses in the painted style, our own designs (the owner chose all five, 30 Dec 2026): queenslander, federation, terrace, beach, homestead.
Each in four finenesses (fine(n)): 0 from close by, 1 from some way off and from close by on weak devices, 2 the middle, 3 the skyline: always the same house, the same colours, first the bevels go, then the
sticks grow fewer, then whole walls are one face. pack.py OUT homes packs them for village-houses.js. A part's `slot` says what a house may wear in a colour of its own: 1 walls, 2 roof, 3 door and shutters, 4 rails"""
import iron as I_
from iron import *
import chunky as K
I_IRON=I_.iron; FINE=0
def fine(n): global FINE; FINE=n; lod((0,1,2,2)[n])
# ---- close by: thin sticks need no bevel, tiles, bricks and iron lace fewer faces than the farm's ----
import parts as P_
_sweep=K.sweep; _tile=P_.tile; _tube=K.tube
def sweep(P,w,d,c=.035,up=(0,0,1),caps=True,wide=None):
    if FINE==0 and min(w,d)<.075 and len(P)<9:
        K.LOD=1; r=_sweep(P,w,d,c,up,caps and len(P)>2,wide); K.LOD=0; return r[0],r[1],r[2]+.25
    return _sweep(P,w,d,c,up,caps,wide)
def tube(P,r,n=7,r1=None): return _tube(P,r*1.12 if FINE==0 and r<.03 else r,3 if FINE==0 and r<.03 else n,r1)
def tile(w,l,th,c=.028,back=False):
    if FINE: return _tile(w,l,th,c,back)
    q=w*.22; x=w/2; z=th; L=[([(-x,-l+q,z),(-x+q,-l,z),(x-q,-l,z),(x,-l+q,z),(x*.97,0,th*.35),(-x*.97,0,th*.35)],0),([(-x+q,-l,0),(x-q,-l,0),(x-q,-l,z),(-x+q,-l,z)],.9),([(-x,-l+q,0),(-x+q,-l,0),(-x+q,-l,z),(-x,-l+q,z)],.6),([(x-q,-l,0),(x,-l+q,0),(x,-l+q,z),(x-q,-l,z)],.6)]
    if back: L.append(([(x,-l+q,0),(x-q,-l,0),(-x+q,-l,0),(-x,-l+q,0)],0))
    return hard(L)
for m_ in (I_,P_): m_.sweep=sweep; m_.tube=tube
_slab=K.slab; _lathe=K.lathe; _box=K.box
def slab(P,d,c=.03,dome=0,whole=0): # whole: seen from beside as well, else from afar it is only its front
    if FINE==0 or whole: return _slab(P,d,c,dome)
    P=np.array(P,float); f=tri(P); return np.array([(*p,d) for p in P]),np.array(f),np.zeros(len(f))
def lathe(prof,n=16,edge=(),a0=0,a1=TAU): # from afar fewer rings: the ends and what stands out most
    r=(99,5,4,3)[FINE]
    if len(prof)>r:
        prof=list(prof); keep=set([0,len(prof)-1])
        while len(keep)<r: # the ring that lies farthest from the line between its neighbours
            K_=sorted(keep); best=max(((abs((prof[i][0]-prof[a][0])-(prof[b][0]-prof[a][0])*(prof[i][1]-prof[a][1])/((prof[b][1]-prof[a][1]) or 1e-6)),i) for a,b in zip(K_,K_[1:]) for i in range(a+1,b)),default=None)
            if not best: break
            keep.add(best[1])
        prof=[prof[i] for i in sorted(keep)]; edge=()
    return _lathe(prof,n if FINE<3 else 5,edge,a0,a1)
def box(w,h,d,c=.035,back=True):
    if FINE<2: return _box(w,h,d,c,back)
    x,y,z=w/2,h/2,d/2; return hard(([([(-x,-y,-z),(x,-y,-z),(x,-y,z),(-x,-y,z)],0)] if FINE==2 and w>1 and d>.5 else [])+[([(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],0),([(x,-y,z),(x,-y,-z),(x,y,-z),(x,y,z)],0),([(-x,-y,-z),(-x,-y,z),(-x,y,z),(-x,y,-z)],0),([(-x,y,z),(x,y,z),(x,y,-z),(-x,y,-z)],.6)])
P_.tile=tile
class rough: # what stands at the back or high up is drawn one step plainer
    def __enter__(s): global FINE; s.f=FINE; fine(max(1,FINE))
    def __exit__(s,*a): fine(s.f)
# ---- the same pieces, plainer ----
def q_(k,m,x0,x1,y0,y1,z,mat,col,e=0,**o): k.add(hard([([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],e)]),mat,col,m,**{'var':0,**o})
def both(k,P,mat,col,**o): k.add(hard([(P,0),(P[::-1],0)]),mat,col,**{'var':0,**o}) # a face seen from both sides
def bar(k,a,b,w,d,mat,col,up=(0,1,0),ends=0,**o): # a squared stick: w across, d along up; from afar without its underside and ends
    a,b=np.array(a,float),np.array(b,float); t=unit(b-a); u=np.asarray(up,float); u=u if abs(unit(u)@t)<.995 else np.array([0,0,1.]); u=unit(u-t*(u@t)); s=np.cross(u,t); x,y=s*w/2,u*d/2; L=[([a+x-y,a+x+y,b+x+y,b+x-y],.4),([a-x+y,a-x-y,b-x-y,b-x+y],.4),([a+x+y,a-x+y,b-x+y,b+x+y],.6)]
    if FINE<2: L.append(([a-x-y,a+x-y,b+x-y,b-x-y],0))
    if ends: L+=[([a+x+y,a+x-y,a-x-y,a-x+y],0),([b+x-y,b+x+y,b-x+y,b-x-y],0)]
    V,F,E=hard(L); 
    if np.cross(V[1]-V[0],V[2]-V[0])@x<0: F=F[:,::-1]
    k.add((V,F,E),mat,col,**{'var':0,**o})
def flat(k,m,x0,x1,z0,z1,y,mat,col,**o): k.add(hard([([(x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0)],0)]),mat,col,m,**{'var':0,**o}) # seen from above
def deck(k,x0,x1,z0,z1,y,n,col='#c99a68',along=0,m=None,var=.12): # a floor of boards that run to z (along: to x)
    n=(n,max(2,round(n*.6)),max(2,n//5),1)[FINE]; W=(z1-z0 if along else x1-x0); m=M() if m is None else m
    for i in range(n):
        a,b=W*i/n,W*(i+1)/n; g=.006 if FINE<2 else 0; r=(x0,x1,z0+a+g,z0+b-g) if along else (x0+a+g,x0+b-g,z0,z1)
        if FINE==0: k.add(box(r[1]-r[0],.07,r[3]-r[2],.014),WOOD,col,m@M(((r[0]+r[1])/2,y-.035,(r[2]+r[3])/2)),var=var)
        else: flat(k,m,*r,y,WOOD,col,var=var)
    if FINE==1: flat(k,m,x0,x1,z0,z1,y-.03,PLAIN,'#5d4838')
def iron(kit,m,w,S,cols,seed,left=0,right=0,p=.20,h=.036,rows=2,ny=1,f=None,under='#6b5a50',slot=2):
    if FINE==0: n0=len(kit); I_IRON(kit,m,w,S,cols,seed,left,right,p,h,rows,ny,f,under); [q.update(slot=slot) for q in kit[n0:] if q['mat']==TILE]; return
    f=f or (lambda x,s,z:(x,s,z)); top=lambda x:S*max(0,min(1,(x+w/2)/left if left else 1,(w/2-x)/right if right else 1)); cut=(0,(0,.14,.42,1) if ny>1 else (0,1),(0,.2,.5,1) if ny>1 else (0,1),(0,1))[FINE]; ny=len(cut)-1; g=(0,.21,.52,99)[FINE]; n=max(1,2*round(w/g/2)) if FINE<3 else 1; X=np.unique(np.round([-w/2+w*i/n for i in range(n+1)]+([-w/2+left] if left else [])+([w/2-right] if right else []),4)); L=([],[]); lip=[]; hh=0
    Z=[hh*(i%2) for i in range(len(X))]
    for i in range(len(X)-1):
        a,b=X[i],X[i+1]; ta,tb=top(a),top(b)
        for j in range(ny): c,d=cut[j],cut[j+1]; Q=[(a,ta*c,Z[i]),(b,tb*c,Z[i+1]),(b,tb*d,Z[i+1]),(a,ta*d,Z[i])]; Q=[v for t,v in enumerate(Q) if not any(np.allclose(v,u) for u in Q[:t])]; len(Q)>2 and L[i%2].append(([f(*v) for v in Q],.0))
        if FINE<3: lip.append(([f(a,0,-.03),f(b,0,-.03),f(b,0,Z[i+1]),f(a,0,Z[i])],.8))
    c0=np.mean([hexc(c) for c in cols],0)
    for Q,t in ((L[0],1.24 if FINE<3 else 1.05),(L[1],.86),(lip,.8)): Q and kit.add(hard(Q),TILE,shade_(c0,t),m,var=0,slot=slot)
    if FINE<3:
        P=[f(-w/2,0,-.035),f(w/2,0,-.035),f(w/2-right,S,-.035),f(-w/2+left,S,-.035)]; kit.add(hard([([P[1],P[0],P[3],P[2]],0)]),WOOD,under,m,var=0)
def roll(kit,P,r,col,n=8):
    if FINE<2: kit.add(tube(P,r,n),TILE,col,var=.04,slot=2)
    elif FINE==2: kit.add(sweep([P[0],P[-1]],r*1.8,r*1.6,.02,caps=False),TILE,col,var=0,slot=2)
def gutter(kit,P,col,w=.13,h=.15,up=(0,1,0)): I_.gutter(kit,P,col,w,h,up) if FINE==0 else [bar(kit,a,b,w,h,WOOD,col,up) for a,b in zip(P,P[1:]) if FINE<3]
def eaves(kit,x,z,y,col,**o): R4=ring_(x,z,y); [gutter(kit,[R4[i],R4[(i+1)%4]],col,**o) for i in range(4)]
ring_=I_.ring_
def hip(kit,L,D,y,rise,cols,seed,cap,fascia=None,at=(0,0),rows=3):
    run=D/2; pitch=math.atan2(rise,run); S=math.hypot(run,rise); ox,oz=at; e=(L-D)/2
    for yaw,w,d in ((0,L,D/2),(HP,D,L/2),(PI,L,D/2),(-HP,D,L/2)): iron(kit,plane((ox+math.sin(yaw)*d,y,oz+math.cos(yaw)*d),yaw,pitch),w,S,cols,seed+yaw,run,run,rows=rows)
    roll(kit,[(ox-e-.05,y+rise+.04,oz),(ox+e+.05,y+rise+.04,oz)],.085,cap)
    for sx in (1,-1):
        for sz in (1,-1): roll(kit,[(ox+sx*L/2,y+.03,oz+sz*D/2),(ox+sx*max(e,.0),y+rise+.04,oz)],.070,cap)
    if fascia: R4=[(ox+a[0],a[1],oz+a[2]) for a in ring_(L/2-.03,D/2-.03,y-.04)]; [gutter(kit,[a,b],fascia) for a,b in zip(R4,R4[1:]+R4[:1])]
def skirt(kit,x0,z0,x1,z1,y0,y1,cols,seed,cap,fascia,sides=(0,1,2,3)):
    for i,(yaw,w,d,run,side) in enumerate(((0,2*x1,z1,z1-z0,x1-x0),(HP,2*z1,x1,x1-x0,z1-z0),(PI,2*x1,z1,z1-z0,x1-x0),(-HP,2*z1,x1,x1-x0,z1-z0))):
        if i in sides: r=y1-y0; iron(kit,plane((math.sin(yaw)*d,y0,math.cos(yaw)*d),yaw,math.atan2(r,run)),w,math.hypot(run,r),cols,seed+i*7,side,side,rows=1)
    [roll(kit,[(sx*x1,y0+.03,sz*z1),(sx*x0,y1+.03,sz*z0)],.062,cap) for sx in (1,-1) for sz in (1,-1)]; eaves(kit,x1-.03,z1-.03,y0-.04,fascia)
def shade_(c,f): return np.clip(hexc(c)*f,0,1) if isinstance(c,str) else np.clip(np.asarray(c)*f,0,1)
def weather(kit,m,w,y0,y1,col,seed,half=None,h=.205):
    if FINE==0: n0=len(kit); I_.weather(kit,m,w,y0,y1,col,seed,half,h); [q.update(slot=1) for q in kit[n0:]]; return
    half=half or (lambda y:w/2); h=(0,h,h*2.4,99)[FINE]; n=max(1,round((y1-y0)/h)); h=(y1-y0)/n; Y=[y0+i*h for i in range(n+1)]
    if FINE>1 and half(y1-.001)<w/2-.05: s_=max([y for y in np.linspace(y0,y1,60) if half(y)>=half(y0)-1e-6]); Y=sorted([y for y in Y if abs(y-s_)>h*.3 or y in (Y[0],Y[-1])]+([s_] if s_-y0>.05 else []))
    for i in range(len(Y)-1):
        y,t=Y[i],Y[i+1]; a,b=half(y),half(t-.001 if t>=y1 else t)
        if a<.03: break
        g=.028 if FINE==1 else 0; c=1+(.05 if i%2 else -.05)*(0,1,1.6,0)[FINE]; s=a+(b-a)*g/h
        if g: kit.add(hard([([(-a-.02,y,.02),(a+.02,y,.02),(s+.02,y+g,.02),(-s-.02,y+g,.02)],0)]),WOOD,shade_(col,.62 if FINE<2 else .72),m,var=0,slot=1)
        o=.042 if FINE>1 and half(y0)>w/2-.01 and half(y1)>w/2-.01 else 0; kit.add(hard([([(-s-o,y+g,.042),(s+o,y+g,.042),(b+o,t,.042 if o or FINE>1 else .012),(-b-o,t,.042 if o or FINE>1 else .012)],.12)]),WOOD,shade_(col,c),m,var=0,slot=1)
def bricks0(kit,m,w,y0,y1,cols,seed,half,h,l,joint): # each brick its front, its lit upper edge and its shaded lower one
    half=half or (lambda y:w/2); n=round((y1-y0)/h); h=(y1-y0)/n; kit.add(sheet(6,8,lambda u,v:((2*u-1)*half(y0+v*(y1-y0)),y0+v*(y1-y0),0)),PLASTER,joint,m,var=0)
    for j in range(n):
        y=y0+j*h; a=min(half(y),half(y+h)); x=-a-(l/2 if j%2 else 0); i=0
        while x<a-.04:
            q=seed+j*17.3+i*2.9; x0,x1=max(-a,x)+.011,min(a,x+l)-.011; x+=l; i+=1
            if x1-x0<.05: continue
            d=.030+.018*R(q); c,e=y+.011,y+h-.011; kit.add(hard([([(x0,c+.012,d),(x1,c+.012,d),(x1,e-.012,d),(x0,e-.012,d)],0),([(x0,e-.012,d),(x1,e-.012,d),(x1,e,0),(x0,e,0)],1),([(x0,c,0),(x1,c,0),(x1,c+.012,d),(x0,c+.012,d)],.3)]),STONE,pick(cols,q+1),m,var=.10)
def bricks(kit,m,*a,**o): n0=len(kit); bricks_(kit,m,*a,**o); [q.update(slot=1) for q in kit[n0:]]
def bricks_(kit,m,w,y0,y1,cols,seed,half=None,h=.165,l=.40,joint='#d9b79a'):
    if FINE==0: return bricks0(kit,m,w,y0,y1,cols,seed,half,h,l,joint)
    half=half or (lambda y:w/2); mean=np.mean([hexc(c) for c in cols],0)*.86+hexc(joint)*.14; z=.02 if FINE==1 else .035; kit.add(hard([([(-half(y0)-z,y0,z),(half(y0)+z,y0,z),(half(y1)+z,y1,z),(-half(y1)-z,y1,z)],0)]),STONE,mean,m,var=0)
    if FINE==3: return
    k=(0,1,2)[FINE]; h*=k; l*=k; n=round((y1-y0)/h); h=(y1-y0)/n; L={}
    for j in range(n):
        y=y0+j*h; a=min(half(y),half(y+h)); c=int(2*a/l)
        for i in range(c+1):
            q=seed+j*17.3+i*2.9
            if R(q)>(.34 if FINE==1 else .22): continue
            x=-a+(i+(.5 if j%2 else 0))*l; x0,x1=max(-a,x)+.012,min(a,x+l)-.012
            if x1-x0>.1: L.setdefault(int(R(q+1)*3),[]).append(([(x0,y+.012,.05),(x1,y+.012,.05),(x1,y+h-.012,.05),(x0,y+h-.012,.05)],R(q+5)*.5))
    for t,Q in L.items(): kit.add(hard(Q),STONE,np.clip(mean*(1.45,.74,1.22)[t],0,1),m,var=0)
def band(kit,m,w,y,h,d,col,mat=STONE,c=.03):
    if FINE==0: return I_.band(kit,m,w,y,h,d,col,mat,c)
    if FINE==1: kit.add(box(w,h,d,c),mat,col,m@M((0,y,d/2-.05)),var=0)
    else: q_(kit,m,-w/2,w/2,y-h/2,y+h/2,d-.05,mat,col)
def pole(kit,x,z,y0,y1,col,t=.15,foot=None,turned=0,slot=0):
    if FINE==0: n0=len(kit); I_.pole(kit,x,z,y0,y1,col,t,foot,turned); [q.update(slot=slot) for q in kit[n0:]]; return
    if FINE<3: bar(kit,(x,y0,z),(x,y1,z),t,t,WOOD,col,(0,0,1),slot=slot); kit[-1]['F'].shape; q_(kit,M((x,0,z),(0,PI,0)),-t/2,t/2,y0,y1,t/2,WOOD,col,slot=slot) if FINE==2 else None
    else: [q_(kit,M((x,0,z),(0,a,0)),-t/2,t/2,y0,y1,t/2,WOOD,col,slot=slot,keep=1) for a in (0,HP,-HP)]
def knee(kit,p,d,col,r=.36,ring=1,slot=0):
    p=np.array(p,float); d=unit(d); C=p+d*r-np.array([0,r,0])
    if FINE==0:
        n=np.cross(d,(0,1,0)); A=[C-d*math.cos(t)*r+np.array([0,math.sin(t)*r,0]) for t in np.linspace(0,HP,5)]; kit.add(sweep(A,.075,.085,.018,up=n,caps=False),WOOD,col,var=0,slot=slot)
        if ring: c=p+d*r*.24-np.array([0,r*.24,0]); q=r*.17; kit.add(sweep([c+d*math.cos(t)*q+np.array([0,math.sin(t)*q,0]) for t in np.linspace(0,TAU+TAU/8,10)],.045,.07,.010,up=n,caps=False),WOOD,col,var=0,slot=slot)
    elif FINE==1:
        o=[C-d*math.cos(t)*(r+.03)+np.array([0,math.sin(t)*(r+.03),0]) for t in np.linspace(0,HP,4)]; i=[C-d*math.cos(t)*(r-.05)+np.array([0,math.sin(t)*(r-.05),0]) for t in np.linspace(0,HP,4)]
        L=[[i[j],o[j],o[j+1],i[j+1]] for j in range(3)]; kit.add(hard([(q,0) for q in L]+[(q[::-1],0) for q in L]),WOOD,col,var=0,slot=slot)
    elif FINE==2: both(kit,[p-np.array([0,r,0]),p-np.array([0,r*.4,0])+d*r*.35,p+d*r,p],WOOD,col,slot=slot)
def rail(kit,A,B,col,h=.78,gap=.17,cross=0,y0=.10,top=None,slot=0):
    if FINE==0: n0=len(kit); I_.rail(kit,A,B,col,h,gap,cross,y0,top); [q.update(slot=slot) for q in kit[n0:]]; return
    A,B=np.array(A,float),np.array(B,float); l=np.linalg.norm(B-A); d=(B-A)/l; up=np.array([0,1.,0]); s=np.cross(up,d)
    if FINE==3: both(kit,[A+up*h*.74,B+up*h*.74,B+up*h,A+up*h],WOOD,shade_(top or col,.9),slot=0 if top else slot); return
    bar(kit,A+up*h,B+up*h,.15,.09,WOOD,top or col,slot=0 if top else slot); L=[]
    if FINE==1: bar(kit,A+up*y0,B+up*y0,.08,.08,WOOD,col,slot=slot)
    if cross:
        n=max(1,round(l/.80)); w=.04
        for i in range(n): a,b=A+d*l*(i/n),A+d*l*((i+1)/n); L+=[[a+up*(y0-w),a+up*(y0+w),b+up*(h+w-.04),b+up*(h-w-.04)],[b+up*(y0-w),b+up*(y0+w),a+up*(h+w-.04),a+up*(h-w-.04)]]
    else:
        n=max(2,round(l/(gap if FINE==1 else gap*2.1))); w=.032 if FINE==1 else .05
        for i in range(1,n): p=A+d*l*i/n; L.append([p-d*w+up*y0,p+d*w+up*y0,p+d*w+up*h,p-d*w+up*h])
    kit.add(hard([(q,0) for q in L]+[(q[::-1],0) for q in L]),WOOD,col,var=0,slot=slot)
def stairs(kit,m,w,H,n,col,side,run=.27,h=.78):
    if FINE==0: return I_.stairs(kit,m,w,H,n,col,side,run,h)
    k=Kit(); Z=(n+.15)*run; up=(0,.8,.6)
    if FINE<3:
        for i in range(n): y=H-(i+1)*H/(n+1); a,b=i*run,i*run+run+.07; k.add(hard([([(-w/2,y,b),(w/2,y,b),(w/2,y,a),(-w/2,y,a)],0),([(-w/2,y-.085,b),(w/2,y-.085,b),(w/2,y,b),(-w/2,y,b)],.5)]),WOOD,col,var=.09)
    else: k.add(hard([([(-w/2,0,Z),(w/2,0,Z),(w/2,H,0),(-w/2,H,0)],0)]),WOOD,shade_(col,.8),var=0)
    for s in (1,-1):
        x=s*(w/2+.04)
        if FINE<3: bar(k,(x,H-.10,-.02),(x,-.02,Z),.10,.30,WOOD,side,up); bar(k,(x,H+h,0),(x,h+.02,Z-.04),.12,.085,WOOD,side,up); bar(k,(x,-.05,Z-.04),(x,h+.24,Z-.04),.13,.13,WOOD,side,(0,0,1),1)
        if FINE==3: both(k,[(x,h*.74,Z),(x,H+h*.74,0),(x,H+h,0),(x,h,Z)],WOOD,shade_(side,.9)); both(k,[(x,-.05,Z),(x,H-.25,0),(x,H,0),(x,.25,Z)],WOOD,side)
        else: a,b=np.array([x,H+h,0]),np.array([x,h+.02,Z-.04]); T=[a+(b-a)*t for t in np.linspace(0,1,max(3,n if FINE==1 else 4))[1:-1]]; z=np.array([0,0,.028]); y=np.array([0,h-.06,0]); L=[[p-y+z,p-y-z,p-z,p+z] for p in T]; k.add(hard([(q,0) for q in L]+[(q[::-1],0) for q in L]),WOOD,side,var=0)
    kit.put(k,m)
def stump(kit,x,z,h,col='#7a5a44'):
    if FINE==0: kit.add(sweep([(x,-.1,z),(x,h-.05,z)],.22,.22,.035,up=(0,0,1),caps=False),WOOD,col,var=.10)
    elif FINE<3: bar(kit,(x,-.1,z),(x,h,z),.22,.22,WOOD,col,(0,0,1))
def battens(kit,A,B,h,col,seed,gap=.155,w=.075): # upright slats, and the dark of the room below behind them
    A,B=np.array(A,float),np.array(B,float); l=np.linalg.norm(B-A); d=(B-A)/l; s=np.cross(d,(0,1,0)); m=basis((A+B)/2,d,np.array([0,1.,0]),s); q_(kit,m,-l/2,l/2,-.05,h,-.10,PLAIN,'#3b3440')
    if FINE==3: q_(kit,m,-l/2-.05,l/2+.05,.05,h+.2,.05,WOOD,shade_(col,.40)); return
    n=round(l/(gap*(1,1,2.1)[FINE])); w*=(1,1,1.7)[FINE]; L=[]
    for i in range(n):
        x=(i+.5)*l/n-l/2; y=.09+.02*R(seed+i); a,b=x-w/2,x+w/2; L.append(([(a,y,.022),(b,y,.022),(b,h,.022),(a,h,.022)],0))
        if FINE==0: L+=[([(b,y,.022),(b,y,-.022),(b,h,-.022),(b,h,.022)],.4),([(a,y,-.022),(a,y,.022),(a,h,.022),(a,h,-.022)],.4)]
    for i in range(0,len(L),12): kit.add(hard(L[i:i+12]),WOOD,col,m,var=.05)
    if FINE==0: [bar(kit,A-s*.05+np.array([0,y,0]),B-s*.05+np.array([0,y,0]),.05,.09,WOOD,shade_(col,.8)) for y in (.28,h-.18)]
def glass_(kit,m,w,h,nx,ny,barcol,glass=None,t=.045): # panes and bars, flat
    pane(kit,m@M((0,0,.02)),[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],Col(),1); t=t*(1.1 if FINE<2 else 1.5); L=[]
    if FINE==2: nx,ny=min(nx,2),min(ny,2)
    if glass and FINE<3: 
        if FINE<2: [q_(kit,m,w*(i/nx-.5),w*((i+1)/nx-.5),h*(.5-1/ny),h/2,.03,GLASS,glass[i%len(glass)]) for i in range(nx)]
        else: q_(kit,m,-w/2,w/2,h*(.5-1/3),h/2,.03,GLASS,glass[0])
    for i in range(1,nx): x=w*(i/nx-.5); L.append([(x-t/2,-h/2,.05),(x+t/2,-h/2,.05),(x+t/2,h/2,.05),(x-t/2,h/2,.05)])
    for i in range(1,ny): y=h*(i/ny-.5); L.append([(-w/2,y-t/2,.05),(w/2,y-t/2,.05),(w/2,y+t/2,.05),(-w/2,y+t/2,.05)])
    if L and FINE<3: kit.add(hard([(q,0) for q in L]),WOOD,barcol,m,var=0)
def frame_(k,w,h,t,z,col,foot=1,**o): # a frame round an opening of w by h whose middle is 0,0: front, and at FINE 1 its inner and outer cheeks
    x,y=w/2,h/2; X,Y,B=x+t,y+t,y+(t if foot else 0); L=[[(-X,-B,z),(-x,-B,z),(-x,Y,z),(-X,Y,z)],[(x,-B,z),(X,-B,z),(X,Y,z),(x,Y,z)],[(-x,y,z),(x,y,z),(x,Y,z),(-x,Y,z)]]+([[(-x,-Y,z),(x,-Y,z),(x,-y,z),(-x,-y,z)]] if foot else [])
    if FINE==1: L+=[[(X,-B,z),(X,-B,0),(X,Y,0),(X,Y,z)],[(-X,-B,0),(-X,-B,z),(-X,Y,z),(-X,Y,0)],[(-X,Y,z),(X,Y,z),(X,Y,0),(-X,Y,0)],[(-x,-y,z),(-x,-y,0),(-x,y,0),(-x,y,z)],[(x,-y,0),(x,-y,z),(x,y,z),(x,y,0)]]
    k.add(hard([(q,.4) for q in L]),WOOD,col,var=0,**o)
def sash(kit,m,w,h,trim,barcol,nx=2,ny=2,glass=None,sill=1,head=1,t=.12,hood=None,seed=1):
    if FINE==0: n0=len(kit); I_.iron=iron; I_.sash(kit,m,w,h,trim,barcol,nx,ny,glass,sill,head,t,hood,seed); I_.iron=I_IRON; return
    k=Kit()
    if FINE==3: q_(k,None,-w/2-t,w/2+t,-h/2-t,h/2+t,.05,WOOD,trim); pane(k,M((0,0,.06)),[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],Col(),1); kit.put(k,m); return
    glass_(k,M(),w,h,nx,ny,barcol,glass); frame_(k,w,h,t,.12,trim)
    if FINE==1: sill and bar(k,(-w/2-t-.05,-h/2-.05,.12),(w/2+t+.05,-h/2-.05,.12),.24,.10,WOOD,trim,ends=1); head and bar(k,(-w/2-t-.03,h/2+.09,.08),(w/2+t+.03,h/2+.09,.08),.20,.13,WOOD,trim,ends=1)
    if hood:
        a=.62; W=w+.62; q=Kit(); iron(q,plane((0,h/2+.10,.56),0,a),W,.66,hood,seed,rows=1); k.put(q); L=[([(s*(W/2-.07),h/2+.12,.52),(s*(W/2-.07),h/2+.50,.03),(s*(W/2-.07),h/2+.02,.03)][::o],0) for s in (1,-1) for o in (1,-1)]; k.add(hard(L),WOOD,trim,var=0)
    kit.put(k,m)
def pdoor(kit,m,w,h,col,trim,seed,light=None,over=.34):
    if FINE==0:
        n0=len(kit); I_.pdoor(kit,m,w,h,col,trim,seed,light,over); [q.update(slot=3) for q in kit[n0:] if isinstance(q['col'],str) and q['col']==col and col!=trim]; return
    k=Kit(); t=.13; H=h+(over+.10 if over else 0); g=light or ['#f2b84b','#d9604f','#5f9e7d']
    q_(k,None,-w/2,w/2,0,h,.05,WOOD,col,slot=3)
    if FINE<3 and over: q_(k,None,-w/2,w/2,h,h+.10,.06,WOOD,trim); [q_(k,None,w*(i/3-.5)+.01,w*((i+1)/3-.5)-.01,h+.10,H,.04,GLASS,g[i%len(g)]) for i in range(3)] if FINE==1 else q_(k,None,-w/2,w/2,h+.10,H,.04,GLASS,g[0])
    if FINE==1:
        for s in (1,-1):
            for y,l in ((h*.24,h*.30),(h*.68,h*.40)):
                if light and y>h/2: q_(k,None,s*w*.235-w*.165,s*w*.235+w*.165,y-l/2,y+l/2,.075,GLASS,light[0])
                else: q_(k,None,s*w*.235-w*.17,s*w*.235+w*.17,y-l/2,y+l/2,.085,WOOD,shade_(col,1.14),.4,slot=3); q_(k,None,s*w*.235-w*.19,s*w*.235+w*.19,y-l/2-.035,y-l/2,.084,WOOD,shade_(col,.6),slot=3)
        k.add(ball(.055,6,4),PLAIN,'#e6b34a',M((w*.41,h*.47,.11)),var=0); bar(k,(-w/2-.2,.03,.14),(w/2+.2,.03,.14),.28,.08,STONE,'#c9bca9',ends=1)
    elif FINE==2 and light: [q_(k,None,s*w*.235-w*.165,s*w*.235+w*.165,h*.48,h*.88,.07,GLASS,light[0]) for s in (1,-1)]
    q=Kit(); frame_(q,w,H,t,.14 if FINE<3 else .06,trim,0); k.put(q,M((0,H/2,0))); kit.put(k,m)
def shutters(k,m,w,h,shut):
    for s in (1,-1):
        q=m@M((s*(w/2+.13),0,.06),(0,-s*.16,0))@M((s*w*.23,0,0))
        if FINE==0: k.add(_box(w*.44,h,.05,.014,False),WOOD,shut,q@M((0,h/2,0)),var=0,slot=3)
        else: q_(k,q,-w*.22,w*.22,0,h,.03,WOOD,shut,slot=3)
        n=(14,9,4,0)[FINE]
        if n: a=lambda t:.12+(h-.24)*t/n; k.add(hard([([(-w*.17,a(i),.035),(w*.17,a(i),.035),(w*.17,a(i+.5),.050 if FINE==0 else .035),(-w*.17,a(i+.5),.050 if FINE==0 else .035)],.3) for i in range(n)]),WOOD,shade_(shut,.68),q,var=0,slot=3)
def french(kit,m,w,h,trim,barcol,seed,shut=None):
    if FINE==0:
        I_.french(kit,m,w,h,trim,barcol,seed,None); shut and shutters(kit,m,w,h,shut); return
    k=Kit()
    if FINE==3: q_(k,None,-w/2-.11,w/2+.11,0,h+.12,.04,WOOD,trim); pane(k,M((0,h*.6,.055)),[(-w/2+.08,-h*.36),(w/2-.08,-h*.36),(w/2-.08,h*.36),(-w/2+.08,h*.36)],Col(),1)
    else:
        q_(k,None,-w/2,w/2,0,h,.05,WOOD,shade_(trim,.90))
        for s in ((1,-1) if FINE==1 else (0,)): q=Kit(); glass_(q,M(),(w/2-.14) if s else w-.12,h*.70,2,3 if s else 2,barcol); k.put(q,M((s*w/4,h*.60,.04)))
        q=Kit(); frame_(q,w,h,.12,.13,trim,0); k.put(q,M((0,h/2,0))); 
        if FINE==1: q_(k,None,-.02,.02,0,h,.10,WOOD,trim); q_(k,None,-.012,.012,0,h,.105,WOOD,'#8d7f70')
    shut and shutters(k,M(),w,h,shut)
    kit.put(k,m)
def lace(kit,m,w,h,col,cell=.40,slot=4):
    if FINE==0: n0=len(kit); I_.lace(kit,m,w,h,col,cell); [q.update(slot=slot) for q in kit[n0:]]; return
    k=Kit()
    if FINE==3: both(k,[(-w/2,.05,0),(w/2,.05,0),(w/2,h,0),(-w/2,h,0)],PLAIN,shade_(col,.75),slot=slot); kit.put(k,m); return
    bar(k,(-w/2,h,0),(w/2,h,0),.13,.085,PLAIN,col,slot=slot); n=max(1,round(w/(cell if FINE==1 else cell*1.5))); q=w/n; L=[]; s=lambda a,b,r=.022:(lambda d:L.append([(a[0]+d[1]*r,a[1]-d[0]*r,0),(b[0]+d[1]*r,b[1]-d[0]*r,0),(b[0]-d[1]*r,b[1]+d[0]*r,0),(a[0]-d[1]*r,a[1]+d[0]*r,0)]))(unit((b[0]-a[0],b[1]-a[1])))
    s((-w/2,.07),(w/2,.07),.03); s((-w/2,h-.13),(w/2,h-.13)) if FINE==1 else None
    for i in range(n+1): s((-w/2+i*q,.05),(-w/2+i*q,h),.022 if FINE==1 else .03)
    for i in range(n):
        x=-w/2+(i+.5)*q; y=.07+(h-.20)*.5; r=q*.30
        if FINE==1: C=[(x+math.cos(a)*r,y+math.sin(a)*r) for a in np.linspace(0,TAU,7)]; [s(C[j],C[j+1],.024) for j in range(6)]; s((x,.07),(x,y-r)); s((x,y+r),(x,h-.13)); L.append([(x-.05,y-.05,0),(x+.05,y-.05,0),(x+.05,y+.05,0),(x-.05,y+.05,0)]); [s((x+a*r*.8,y+b*r*.7),(x+a*q*.46,y+b*(r+.09)),.02) for a in (1,-1) for b in (1,-1)]
        else: L+=[[(x-r,y,0),(x,y-r,0),(x+r,y,0),(x,y+r,0)]]; s((x,.07),(x,h),.03)
    k.add(hard([(q,0) for q in L]+[(q[::-1],0) for q in L]),PLAIN,col,var=0,slot=slot); kit.put(k,m)
def frieze(kit,m,w,h,col,cell=.34,slot=4):
    if FINE==0: n0=len(kit); I_.frieze(kit,m,w,h,col,cell); [q.update(slot=slot) for q in kit[n0:]]; return
    k=Kit()
    if FINE==3: both(k,[(-w/2,-h*.6,0),(w/2,-h*.6,0),(w/2,0,0),(-w/2,0,0)],PLAIN,shade_(col,.85),slot=slot); kit.put(k,m); return
    n=max(2,round(w/(cell if FINE==1 else cell*1.8))); q=w/n; b=h*.52; L=[[(-w/2,-.045,0),(w/2,-.045,0),(w/2,0,0),(-w/2,0,0)],[(-w/2,-b-.02,0),(w/2,-b-.02,0),(w/2,-b+.02,0),(-w/2,-b+.02,0)]]
    for i in range(n):
        x=-w/2+(i+.5)*q; r=min(q,b)*.42; L+=[[(x-r,-b/2,0),(x,-b/2-r,0),(x+r,-b/2,0),(x,-b/2+r,0)],[(x-q*.46,-b,0),(x,-h*1.08,0),(x+q*.46,-b,0)][::1]]
    for s in (1,-1): X=s*w/2; T=[(X,-b,0),(X-s*.55,-b,0),(X-s*.16,-h*1.3,0),(X,-h*1.9,0)]; L.append(T if s<0 else T[::-1])
    k.add(hard([(q,0) for q in L]+[(q[::-1],0) for q in L]),PLAIN,col,var=0,slot=slot); kit.put(k,m)
def chimney0(*a): I_.bricks,b=bricks_,I_.bricks; I_.chimney(*a); I_.bricks=b
def chimney(kit,m,w,d,y0,y1,cols,seed,cap='#f3e3c4',pots=2):
    if FINE==0: return chimney0(kit,m,w,d,y0,y1,cols,seed,cap,pots)
    for a,l,b in ((0,w,d),(HP,d,w),(PI,w,d),(-HP,d,w)): bricks_(kit,m@M((0,0,0),(0,a,0))@M((0,0,b/2)),l,y0,y1,cols,seed+a,l=.30)
    for y,g,h in (((y1-.42,.10,.09),(y1+.03,.22,.20),(y1+.17,.10,.08)) if FINE==1 else ((y1+.05,.20,.24),)): kit.add(box(w+g,h,d+g,.026),STONE,cap,m@M((0,y,0)),var=0)
    for i in range(pots):
        q=m@M(((i-(pots-1)/2)*w*.48,y1+.20,0)); 
        if FINE==1: kit.add(lathe([(.10,0),(.085,.30),(.12,.33),(.12,.39),(.05,.36)],8),PLAIN,'#c9764e',q,var=0)
        else: bar(kit,(q @ np.array([0,0,0,1]))[:3],(q @ np.array([0,.38,0,1]))[:3],.18,.18,PLAIN,'#c9764e',(0,0,1),FINE==2)
def tank(kit,m,r,h,stand,cols,wood):
    if FINE==0: return I_.tank(kit,m,r,h,stand,cols,wood)
    k=Kit(); n=(0,14,9,6)[FINE]; b=(0,5,3,1)[FINE]
    for i in range(n):
        a,c=TAU*i/n,TAU*(i+1)/n; P=lambda t,y,r_:(math.sin(t)*r_,y,math.cos(t)*r_); Y=stand+.08; [k.add(hard([([P(a,Y+h*j/b,r),P(c,Y+h*j/b,r),P(c,Y+h*(j+1)/b,r),P(a,Y+h*(j+1)/b,r)],0)]),TILE,shade_(cols[0],1.06 if j%2 else .92),var=0) for j in range(b)]; k.add(hard([([P(a,Y+h,r+.06),P(c,Y+h,r+.06),(0,Y+h+.22,0)],0)]),TILE,cols[1],var=0)
    k.add(box(2*r+.14,.10,2*r+.14,.02),WOOD,wood,M((0,stand+.03,0)),var=0); [bar(k,(sx*r*.68,-.1,sz*r*.68),(sx*r*.68,stand,sz*r*.68),.22,.22,WOOD,wood,(0,0,1)) for sx in (1,-1) for sz in (1,-1)] if FINE<3 else None; kit.put(k,m)
def hose(kit,P,col): FINE<2 and I_.hose(kit,P,col)
def pot(kit,x,z,seed,y=0,col='#cf7a50',fl=('#ffffff','#f0708e')):
    if FINE<2:
        with rough(): kit.add(_lathe([(.13,0),(.14,.02),(.19,.26),(.215,.27),(.215,.33),(.18,.33),(.17,.28),(0,.28)],12,(0,2,4)),PLAIN,col,M((x,y,z)),var=0); bush(kit,M((x,y+.33,z)),.21,.21,.26,24,seed); flowers(kit,(x,y+.33,z),(.21,.26,.21),fl,.07,6,seed,0)
def tuft(kit,x,z,seed,n=9,h=.55,col=('#7d9a55','#93ad62','#6c8a4c')): FINE<2 and I_.tuft(kit,x,z,seed,(n,5)[FINE],h,col)
def flowers(k,c,q,fl,r,n,seed,front=1): # they sit on the leaves, their faces outwards, most of them to the front
    c,q=np.array(c,float),np.array(q,float)
    for i in range(n):
        a=(i+.5)/n*(TAU if not front else PI*.96)-(0 if not front else PI*.48)+.25*J(seed+i); e=.42+.55*R(seed+i*3.1); d=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]); p=c+d*q*(1.0+.06*R(seed+i*2)); o=unit(d/q); y=unit(np.array([0,1.,0])-o*o[1]); blossom(k,basis(p+o*.015,np.cross(y,o),y,o),fl[i%len(fl)],r)
def shrub(k,x,y,z,rx,ry,rz,n,seed,fl,r=.09,front=.16): # a bush at the wall with flowers in it
    if FINE==3: k.add(lathe([(.95,-.2),(.75,.55),(0,.95)],10),LEAF,'#649a42',M((x,y,z),(0,0,0),(rx*1.15,ry*1.25,rz*1.1)),var=0); return
    if FINE==2: k.add(lathe([(.98,-.2),(.90,.35),(0,1.0)],13),LEAF,'#649a42',M((x,y,z),(0,0,0),(rx*1.15,ry*1.2,rz*1.1)),var=0); k.add(hard([([(-.09,-.07,0),(.09,-.07,0),(0,.10,0)],0)]*1),PLAIN,fl[0],M((x-.12,y+ry*.8,z+rz*.95),(-.5,0,0)),var=0); k.add(hard([([(-.09,-.07,0),(.09,-.07,0),(0,.10,0)],0)]*1),PLAIN,fl[-1],M((x+.15,y+ry*.6,z+rz*1.0),(-.5,0,0)),var=0); return
    bush(k,M((x,y,z)),rx,rz,ry,n,seed+x); flowers(k,(x,y,z),(rx,ry,rz),fl,r,(8,5)[FINE],seed+x,front)
def quoins(kit,x,z,y0,y1,c,seed,sx,sz):
    if FINE==0: return I_.quoins(kit,x,z,y0,y1,c,seed,sx,sz)
    if FINE==1:
        n=round((y1-y0)/.36); h=(y1-y0)/n
        for i in range(n): a,b=(.44,.30) if i%2 else (.30,.44); kit.add(hard([([(x+sx*.075-(sx*a if sx>0 else 0),y0+i*h+.012,z+sz*.075),(x+sx*.075-(0 if sx>0 else sx*a),y0+i*h+.012,z+sz*.075),(x+sx*.075-(0 if sx>0 else sx*a),y0+(i+1)*h-.012,z+sz*.075),(x+sx*.075-(sx*a if sx>0 else 0),y0+(i+1)*h-.012,z+sz*.075)][::sz],0),([(x+sx*.075,y0+i*h+.012,z+sz*.075),(x+sx*.075,y0+i*h+.012,z+sz*.075-sz*b),(x+sx*.075,y0+(i+1)*h-.012,z+sz*.075-sz*b),(x+sx*.075,y0+(i+1)*h-.012,z+sz*.075)][::sx*sz],0)]),STONE,pick(c.stone,seed+i),var=.05)
    elif FINE==2: bar(kit,(x-sx*.10,y0,z-sz*.10),(x-sx*.10,y1,z-sz*.10),.36,.36,STONE,c.stone[0],(0,0,1))
def stones(kit,m,w,h,c,seed,rows=2,d=.13,y0=0,mean=.42):
    if FINE<2: I_stones(kit,m,w,h,c,seed,rows,d,y0,mean) if FINE==0 else plain_stones(kit,m,w,h,c,seed,rows,d,y0,mean)
    else: q_(kit,m,-w/2,w/2,y0,y0+h,d*.7,STONE,np.mean([hexc(q) for q in c.stone],0)); flat(kit,m,-w/2,w/2,-.09,d*.7,y0+h,STONE,c.stone[0])
from parts import stones as I_stones
def plain_stones(kit,m,w,h,c,seed,rows,d,y0,mean): # painted stones: flat, a dark joint between
    q_(kit,m,-w/2,w/2,y0,y0+h,d*.55,STONE,c.joint); flat(kit,m,-w/2,w/2,-.09,d*.8,y0+h,STONE,c.stone[0]); L={}
    for j in range(rows):
        x=-w/2; i=0; a,b=y0+h*j/rows,y0+h*(j+1)/rows
        while x<w/2-.05: q=seed*7+j*31+i*3.7; s=mean*1.15*(.62+.85*R(q)); s=w/2-x if w/2-(x+s)<mean*.45 else s; g=.018; L.setdefault(int(R(q+9)*len(c.stone)),[]).append(([(x+g,a+g*(1+R(q+1)),d*.8),(x+s-g,a+g*(1+R(q+2)),d*.8),(x+s-g,b-g*(1+R(q+3)),d*.8),(x+g,b-g*(1+R(q+4)),d*.8)],.2)); x+=s; i+=1
    for t,Q in L.items(): kit.add(hard(Q),STONE,c.stone[t],m,var=.04)
def timber(kit,m,P,t,c,seed,d=.15,out=.085,col=None):
    if FINE==0: return I_timber(kit,m,P,t,c,seed,d,out,col)
    if FINE==3 : return
    (x0,y0),(x1,y1)=P[0],P[-1]; e=unit((x1-x0,y1-y0))*1.; n=np.array([e[1],-e[0]])*t/2; L=[([(x0+n[0],y0+n[1],out),(x1+n[0],y1+n[1],out),(x1-n[0],y1-n[1],out),(x0-n[0],y0-n[1],out)],0)]
    if FINE==1: L+=[([(x0+n[0],y0+n[1],0),(x1+n[0],y1+n[1],0),(x1+n[0],y1+n[1],out),(x0+n[0],y0+n[1],out)],.4),([(x0-n[0],y0-n[1],out),(x1-n[0],y1-n[1],out),(x1-n[0],y1-n[1],0),(x0-n[0],y0-n[1],0)],.4)]
    kit.add(hard(L),WOOD,col or c.wood,m,var=0)
from parts import timber as I_timber
def cheeks(k,r,m,col,side=1): # the open ends of a lean-to roof, boarded, from the wall to its eave
    for e in (1,-1):
        P=[r.at(e*.985,v,side)-np.array([0,.02,0]) for v in (0,.35,.7,1)]; y=P[-1][1]-.10; Q=[np.array([P[0][0],y,P[0][2]])]+[np.array([P[-1][0],y,P[-1][2]])]+P[::-1]
        both(k,[tuple((m @ np.append(q,1))[:3]) for q in Q],WOOD,col)
class Roof(Roof):
    def tiles(s,kit,c,seed,n=None,w=.40,skip=None,sides=(1,-1),k0=1.):
        n0=len(kit)
        if FINE==0: super().tiles(kit,c,seed,n,w*1.12,skip,sides,k0)
        else:
            n=n or 6; r=(0,n,max(2,round(n*.55)),1)[FINE]; m=(0,3,2,1)[FINE]; Uv=lambda j:1-(1-j/r)
            for k in sides:
                for j in range(r):
                    L=[]
                    for i in range(m):
                        a,b=-1+2*i/m,-1+2*(i+1)/m; v0,v1=j/r,(j+1)/r; o=(0,.09,.10,.05)[FINE]; q=[s.at(a,v0,k)+s.nor(a,v0,k)*.01,s.at(a,v1,k)+s.nor(a,v1,k)*o,s.at(b,v1,k)+s.nor(b,v1,k)*o,s.at(b,v0,k)+s.nor(b,v0,k)*.01]; L.append((q if k>0 else q[::-1],0))
                        if FINE<3: lo=[q[1]-s.nor(a,1,k)*.09,q[2]-s.nor(b,1,k)*.09]; L.append((([q[1],lo[0],lo[1],q[2]]) if k>0 else [q[2],lo[1],lo[0],q[1]],.8))
                    kit.add(hard(L),TILE,pick(c.roof,seed+j*3.3+k),var=.08)
                    if FINE==1: # some tiles of the row stand out, darker and lighter, and the joints between them
                        t=max(3,round(2*s.X/w)); T={}
                        for i in range(t):
                            e=seed+i*3.1+j*17.3+k; 
                            if R(e)>.42: continue
                            a,b=-1+2*(i+(j%2)*.5)/t+.012,-1+2*(i+1+(j%2)*.5)/t-.012; b=min(1,b)
                            if b-a<.5/t: continue
                            v0,v1=j/r+.12/r,(j+1)/r-.01; f=lambda u,v:s.at(u,v,k)+s.nor(u,v,k)*(.028+.09*(v*r-j)); q=[f(a,v0),f(a,v1),f(b,v1),f(b,v0)]; T.setdefault(int(R(e+2)*2),[]).append((q if k>0 else q[::-1],.0))
                        for g,Q in T.items(): kit.add(hard(Q),TILE,shade_(c.roof[g],(1.22,.74)[g]),var=.05)
                if FINE<3: q=[s.at(-1,0,k)-np.array([0,.06,0]),s.at(1,0,k)-np.array([0,.06,0]),s.at(1,1,k)-np.array([0,.06,0]),s.at(-1,1,k)-np.array([0,.06,0])]; kit.add(hard([(q if k>0 else q[::-1],0)]),WOOD,c.dark,var=0)
        [q.update(slot=2) for q in kit[n0:] if q['mat']==TILE]
    def boards(s,kit,c,ends=(1,-1),t=.13,h=.30,curl=.10):
        if FINE==0: return super().boards(kit,c,ends,t,h,curl)
        n=(0,5,3,1)[FINE]
        for e in ends:
            for k in (1,-1):
                P=[s.at(e,v,k)+np.array([e*t*.42,-.035,0]) for v in np.linspace(0,1,n+1)]; 
                for a,b in zip(P,P[1:]): 
                    bar(kit,a,b,h if 0 else t,h,WOOD,c.wood,np.cross((e*k,0,0),unit(b-a)))
        if FINE<3: [bar(kit,s.at(-1,1,k)-np.array([0,.055,0]),s.at(1,1,k)-np.array([0,.055,0]),.10,.14,WOOD,c.dark) for k in (1,-1)]
    def ridge(s,kit,c,seed,n=9,r=.155):
        if FINE==0: n0=len(kit); super().ridge(kit,c,seed,n,r); [q.update(slot=2) for q in kit[n0:]]
        elif FINE<3: P=[s.at(u,0)+np.array([0,.03,0]) for u in ((-1.02,0,1.02) if FINE==1 else (-1.02,1.02))]; [bar(kit,a,b,r*1.7,r*1.5,TILE,c.roof[1],slot=2) for a,b in zip(P,P[1:])]
# ---- the five ----
def queenslander(seed=3): # timber, high on stumps, a wide verandah, stairs up the front, a tin roof
    k=Kit(); wall='#93ecd4'; tr=WHITE; red=['#b9503f','#c25a47','#ad4a3b','#c4614c']; bar='#e9a23a'; H=1.62; X,Z=2.05,1.60; vx,vz=.0,1.25; T=2.45; c=Col(wood=tr,accent=bar,wall=wall); ex,ez=X+.95,Z+vz # core half sizes; verandah in front and at the right
    wm=walls(X,Z); zoff=-.0
    # stumps, floor, slats round the room below
    for x in (-X+.05,-.95,.95,X-.05,ex-.12):
        for z in (-Z+.1,0,Z-.05,ez-.12): stump(k,x,z,H-.10)
    k.add(box(X+ex+.10,.16,.10,.024),WOOD,tr,M(((ex-X)/2,H-.09,ez)),var=0); [k.add(box(.10,.16,Z+ez+.06,.024),WOOD,tr,M((x,H-.09,(ez-Z)/2)),var=0) for x in (-X,ex)]; k.add(box(X+ex,.16,.10,.024),WOOD,tr,M(((ex-X)/2,H-.09,-Z)),var=0)
    deck(k,-X,ex,Z-.02,ez+.12,H+.025,24); deck(k,X,ex,-Z,Z,H+.025,5)
    for a,b in (((-X,ez-.03),(-.72,ez-.03)),((.72,ez-.03),(ex,ez-.03)),((ex-.0,ez-.05),(ex-.0,-Z)),((-X,-Z),(-X,ez-.03)),((ex,-Z),(-X,-Z))): battens(k,(a[0],0,a[1]),(b[0],0,b[1]),H-.18,tr,seed+a[0])
    k.add(sheet(2,2,lambda u,v:((u-.5)*1.5,v*(H-.1),0)),PLAIN,'#3b3440',M((0,0,ez-1.0)),var=0)
    # the walls: boards
    [weather(k,wm[f],w,H+.02,H+T+.26,wall,seed+f*9) for f,w in enumerate((2*X,2*Z,2*X,2*Z))]
    for sx in (1,-1):
        for sz in (1,-1): k.add(box(.17,T+.28,.17,.03),WOOD,tr,M((sx*(X-.03),H+T/2+.12,sz*(Z-.03))),var=0)
    pdoor(k,wm[0]@M((0,H+.02,.03)),.86,1.72,'#e9b32e',tr,seed,['#e98a6d','#f6d27a']); [french(k,wm[0]@M((x,H+.03,.03)),.74,1.86,tr,tr,seed+x) for x in (-1.32,1.32)]
    [french(k,wm[1]@M((x,H+.03,.03)),.74,1.86,tr,tr,seed+x) for x in (-.70,.80)]
    [sash(k,wm[3]@M((x,H+1.34,.03)),.72,1.02,tr,tr,2,2,['#e0785f','#f0c25a'],hood=red,seed=seed+x) for x in (-.72,.72)]; [sash(k,wm[2]@M((x,H+1.34,.03)),.72,1.02,tr,tr,2,2,hood=red,seed=seed+x) for x in (-1.1,.9)]
    # the verandah: posts, rails, brackets, its own lower roof that bows (a bullnose)
    y1=H+2.16; P=[(-X+.08,ez-.08),(-.72,ez-.08),(.72,ez-.08),(ex-.08,ez-.08),(ex-.08,.55),(ex-.08,-Z+.08)]; [pole(k,x,z,H,y1,tr,.14) for x,z in P]
    for a,b in zip(P,P[1:]):
        d=np.array([b[0]-a[0],0,b[1]-a[1]]); [knee(k,(p[0]+s*unit(d)[0]*.05,y1-.02,p[1]+s*unit(d)[2]*.05),d*s,tr,.33) for p,s in ((a,1),(b,-1))]; k.add(sweep([(a[0],y1+.03,a[1]),(b[0],y1+.03,b[1])],.13,.14,.024),WOOD,tr,var=0)
        if a[0]!=-.72: rail(k,(a[0],H,a[1]),(b[0],H,b[1]),tr,.80,cross=a[1]!=b[1])
    rail(k,(-X+.05,H,Z),(-X+.05,H,ez-.08),tr,.80); hx=ex+.22; ow=X+.22+hx; ox=(hx-X-.22)/2; oz=ez+.22; r=.62; S=1.62; ang=.30
    bow=lambda x,s,z:(lambda t:(x,s-.10*max(0,1-s/.55)**2*0,z-.22*max(0,1-s/.60)**2))(0)
    m=plane((ox,y1+.14,oz),0,ang); iron(k,m,ow,(oz-Z)/math.cos(ang),red,seed+1,0,hx-X,rows=1,ny=5,f=bow); m=plane((hx,y1+.14,(oz-Z-.2)/2),HP,ang); iron(k,m,oz+Z+.2,(hx-X)/math.cos(ang),red,seed+2,oz-Z,0,rows=1,ny=5,f=bow); top=y1+.14+(oz-Z)*math.tan(ang); roll(k,[(hx-.02,y1+.02,oz-.02),(X,top+.02,Z)],.062,red[2])
    # the great roof, and a gable over the stairs
    yr=H+T+.34; hip(k,2*X+.62,2*Z+.62,yr,1.62,red,seed+3,red[2],tr); gw=1.02; gy=y1+.24; g=Roof(2.0,2*gw-.18,0,.98,over=.14,side=.12,sag=0,curve=1.0,wide=0); gm=M((0,gy+.02,ez-.62),(0,-HP,0))
    for s in (1,-1): iron(k,gm@plane((0,.0,s*(gw+.02)),0 if s>0 else PI,math.atan2(.98,gw)),2.0,math.hypot(gw,.98)+.02,red,seed+20+s,rows=1)
    roll(k,[tuple((gm @ np.array([x,1.02,0,1]))[:3]) for x in (-1.05,1.05)],.075,red[2]); fz=ez+.30
    weather(k,M((0,0,fz)),2*gw,gy+.02,gy+.98,wall,seed+31,half=lambda y:max(0,(gw-.10)*(1-(y-gy-.02)/.96)),h=.16)
    for s in (1,-1): k.add(sweep([(s*(gw+.14),gy-.10,fz+.09),(0,gy+1.03,fz+.09)],.19,.09,.024,up=(0,0,1)),WOOD,tr,var=0)
    k.add(box(2*gw+.02,.15,.15,.026),WOOD,tr,M((0,gy,fz+.05)),var=0); k.add(lathe([(.0,0),(.07,.02),(.07,.08),(.035,.12),(.03,.36),(.06,.40),(.055,.47),(0,.52)],9,(1,)),WOOD,tr,M((0,gy+.98,fz+.09)),var=0) # finial
    for i in range(-3,4): x=i*.22; k.add(sweep([(x*.25,gy+.10,fz+.075),(x*1.05,gy+.98-.96*abs(x*1.05)/gw-.18+.02,fz+.075)],.045,.05,.01,up=(0,0,1)),WOOD,tr,var=0) # sun rays
    for s in (1,-1): k.add(lathe([(.03,0),(.03,.14),(.15,.16),(.15,.26),(.06,.36),(0,.37)],10,(3,)),PLAIN,'#c9d0d2',M((s*.5,yr+1.60,0)),var=0) # the round vents on the ridge
    stairs(k,M((0,H,ez+.02)),1.20,0,0,'#c99a68',tr) if 0 else stairs(k,M((0,0,ez+.02)),1.22,H,8,'#c99a68',tr,.255)
    hose(k,[(-X-.26,yr-.05,Z+.24),(-X-.14,yr-.35,Z-.02),(-X-.09,H+.2,Z-.02),(-X-.09,.0,Z-.02)],tr)
    pot(k,-1.55,ez-.40,seed,H+.02); pot(k,1.75,ez-.42,seed+4,H+.02,'#5f93a8',('#f6c445','#ffffff')); [shrub(k,x,.20,ez+.34,.42,.42,.30,60,seed,['#e0466a','#f58aa4','#ffffff']) for x in (-1.5,1.7,2.5)]
    return old(k,1.6,.8)
def federation(seed=5): # red brick, a tall gable with timbers, orange tiles, coloured glass, white and green wood
    k=Kit(); br=['#b4513a','#c05c42','#a84934','#bb6248']; tr=WHITE; gr='#4e7a62'; c=Col(wood=tr,accent=gr,roof=['#cf6a3f','#d97a4a','#c25f38','#dc8655'],dark='#6b4335',wall='#f6e6c6'); F0=.42; HE=2.72; X,Z=2.45,1.75; bx,bw=-1.28,1.18; bz=Z+.80 # the bay that stands forward: its middle, half its width, its front
    wm=walls(X,Z); roof=Roof(2*X,2*Z,HE,2.55,over=.40,side=.36,sag=.07,curve=1.12); e_=.14 if FINE==0 else .292; [stones(k,wm[f]@M((0,0,.05)),w+e_,F0+.40,c,seed+f*3,2,.12,-.40,.52) for f,w in enumerate((2*X,2*Z,2*X,2*Z))]; m0=M((bx,0,bz)); stones(k,m0@M((0,0,.05)),2*bw+e_,F0+.40,c,seed+13,2,.12,-.40,.52); sm=[M((bx+s*bw,0,(Z+bz)/2),(0,s*HP,0)) for s in (1,-1)]; [stones(k,q@M((0,0,.05)),bz-Z+(.1 if FINE==0 else .292),F0+.40,c,seed+15,2,.12,-.40,.52) for q in sm]
    for f,w in enumerate((2*X,2*Z,2*X,2*Z)):
        bricks(k,wm[f],w,F0,HE+.05,br,seed+f*31)
        if f%2: # gable ends, plaster and timbers
            k.add(sheet(16,8,lambda u,v,f=f:((2*u-1)*Z,HE+v*(roof.under((2*u-1)*Z)+.04-HE),.03)),PLASTER,c.wall,wm[f],var=0); band(k,wm[f],2*Z+.1,HE,.17,.20,tr,WOOD); [timber(k,wm[f],[(x,HE+.05),(x,roof.under(x)-.02)],.12,c,seed+x,out=.10,col=gr) for x in (-1.0,-.5,0,.5,1.0)]
        band(k,wm[f],2*[X,Z][f%2]+.08,F0+1.02,.12,.14,tr) if f in (1,2,3) else None
    [bricks(k,q,w,F0,HE+.05,br,seed+77+i) for i,(q,w) in enumerate(((m0,2*bw),(sm[0],bz-Z),(sm[1],bz-Z)))]
    for x in (bx-bw+.0,bx+bw): quoins(k,x,bz,F0,HE,Col(stone=['#f3e2bd','#ead7af','#f7e9cb','#e6d1a6']),seed+x,1 if x>bx else -1,1)
    # the front gable: rough plaster, fan of timbers, white boards, a crest
    rh=2.02; g=Roof(2*Z*.62+bz-Z+1.2,2*bw,0,rh,over=.34,side=.36,sag=.03,curve=1.10,wide=.03); gl=(g.L)/2; gm=M((bx,HE,bz-gl),(0,-HP,0)); q=Kit(); g.tiles(q,c,seed+50,8,.36,sides=(1,-1)); g.boards(q,Col(wood=tr),(1,),.14,.27,.05); g.ridge(q,c,seed+7,7,.13); k.put(q,gm)
    und=lambda x:HE+g.under(x); k.add(sheet(14,8,lambda u,v:((2*u-1)*(bw-.02),HE+v*(und((2*u-1)*bw)+.03-HE),.02)),PLASTER,c.wall,m0,var=0); band(k,m0,2*bw+.12,HE+.02,.18,.22,tr,WOOD); band(k,m0,2*bw*.63,HE+.80,.13,.17,gr,WOOD)
    for x in (-.78,-.46,-.15,.15,.46,.78): timber(k,m0,[(x,HE+.08),(x,min(HE+.76,und(x)-.04))],.10,c,seed+x,out=.09,col=gr)
    for i in range(-2,3): a=i*.42; timber(k,m0,[(0,HE+.86),(math.sin(a)*.62*(1-.25*abs(i)/2),HE+.86+math.cos(a)*.62)],.075,c,seed+i,out=.075,col=tr)
    # the bay window: three lights, a small tiled hood on brackets
    [sash(k,m0@M((x,F0+1.32,.20)),.44,1.22,tr,tr,1,3,[a],sill=0,head=0,t=.10) for x,a in ((-.55,'#d9604f'),(0,'#f2b84b'),(.55,'#5f9e7d'))]; k.add(box(1.86,.16,.44,.035),STONE,'#f3e2bd',m0@M((0,F0+.62,.13)),var=0); k.add(box(1.72,.42,.26,.03),STONE,br[1],m0@M((0,F0+.34,.10)),var=0); k.add(box(1.84,.15,.32,.03),WOOD,tr,m0@M((0,F0+2.02,.12)),var=0)
    h=Roof(1.86,.02,0,.40,over=.52,side=.10,sag=0,curve=1.,wide=.02); q=Kit(); h.tiles(q,c,seed+90,2,.34,sides=(1,)); k.put(q,m0@M((0,F0+2.33,.02))); cheeks(k,h,m0@M((0,F0+2.33,.02)),tr)
    # the verandah at the right, over the door
    y1=F0+1.98; vx0,vx1=bx+bw,X+.62; vz=bz-.05; W=vx1-vx0; deck(k,vx0,vx1,Z-.06,vz+.06,F0+.09,16,'#b8845a'); g_=0 if FINE==0 else .08; stones(k,M(((vx0+vx1+g_)/2,0,vz)),W+g_,F0+.36+g_,c,seed+17,2,.10,-.40,.5); stones(k,M((vx1,0,(vz+Z)/2-.2+g_*.35),(0,HP,0)),vz-Z+.45+g_*.7,F0+.36+g_,c,seed+18,2,.10,-.40,.5)
    P=[(vx0+.12,vz-.06),(.78,vz-.06),(1.86,vz-.06),(vx1-.08,vz-.06),(vx1-.08,Z-.35)]; [pole(k,x,z,F0+.08,y1,tr,.15,turned=1) for x,z in P]
    for i,(a,b) in enumerate(zip(P,P[1:])):
        d=unit((b[0]-a[0],0,b[1]-a[1])); A,B=np.array([a[0],y1,a[1]]),np.array([b[0],y1,b[1]]); k.add(sweep([A+(0,.02,0),B+(0,.02,0)],.14,.13,.024),WOOD,tr,var=0); k.add(sweep([A+(0,-.26,0),B+(0,-.26,0)],.07,.07,.016),WOOD,gr,var=0); l=np.linalg.norm(B-A); [k.add(sweep([A+d*(l*j/max(2,round(l/.13)))+np.array([0,-.24,0]),A+d*(l*j/max(2,round(l/.13)))],.045,.045,.010,up=np.cross(d,(0,1,0))),WOOD,tr,var=0) for j in range(1,max(2,round(l/.13)))]; [knee(k,p+s*d*.06+np.array([0,-.29,0]),d*s,tr,.30) for p,s in ((A,1),(B,-1))]
        if i!=1: rail(k,(a[0],F0+.08,a[1]),(b[0],F0+.08,b[1]),gr,.72,top=tr)
    v=Roof(W+.10,.02,0,.24,over=1.10,side=.14,sag=.02,curve=1.0,wide=.03); q=Kit(); v.tiles(q,c,seed+95,4,.38,sides=(1,)); k.put(q,M(((vx0+vx1)/2+.02,y1+.60,Z-.04))); cheeks(k,v,M(((vx0+vx1)/2+.02,y1+.60,Z-.04)),tr); gutter(k,[(vx0,y1+.13,vz+.18),(vx1+.12,y1+.13,vz+.18)],tr)
    pdoor(k,wm[0]@M((1.32,F0+.06,.05)),.88,1.62,gr,tr,seed,['#f2b84b','#d9604f'],over=.24); sash(k,wm[0]@M((.42,F0+1.36,.05)),.50,1.12,tr,tr,1,3,['#5f9e7d'],seed=2); [k.add(box(1.0,.16*(i+1)*0+.15,.30,.03),STONE,c.stone[i],M((1.32,F0-.06-.16*i,vz+.16+.28*i)),var=.03) for i in range(3)]
    for f,L_ in ((1,((-.8,1),(.75,1))),(3,((-.6,1),(.7,1))),(2,((-1.4,1),(0,1),(1.4,1)))): [sash(k,wm[f]@M((x,F0+1.55,.05)),.74,1.08,tr,tr,2,3,['#d9604f','#f2b84b'],seed=x) for x,_ in L_]
    roof.tiles(k,c,seed+100,8,.40); roof.boards(k,Col(wood=tr),t=.13,h=.27,curl=.05); roof.ridge(k,c,seed+60,11)
    top=HE+rh-.02; [k.add(slab([(-.09,0),(.09,0),(.075,.12),(0,.20),(-.075,.12)],.06,.02),TILE,c.roof[2],M((bx,top+.10,bz+.10-i*.26),(0,HP,0)),var=.08) for i in range(9)]; k.add(lathe([(.09,-.05),(.11,0),(.05,.06),(.10,.14),(.115,.21),(.05,.30),(.02,.56),(0,.58)],10,(1,4)),TILE,c.roof[1],M((bx,top+.10,bz+.34)),var=0)
    chimney(k,M((.55,0,-.55)),.72,.50,HE+1.2,HE+3.75,br,seed+200); chimney(k,M((2.1,0,.20)),.52,.46,HE+.6,HE+3.10,br,seed+230,pots=1)
    [shrub(k,x,.12,z,.40,.38,.30,55,seed,['#ffffff','#f7c2cf','#f0708e'],.085) for x,z in ((bx-.75,bz+.42),(bx+.75,bz+.42),(2.75,vz+.36))]
    return old(k,.5,.8)
def back_(q,D,F0,Y2,tr,s0):
    with rough(): [sash(q,M((0,0,-D),(0,PI,0))@M((x,y,.02)),.66,.95,tr,tr,2,2,seed=s0) for x in (-.6,.6) for y in (F0+1.3,Y2+1.2)]
def terrace(seed=7,n=3): # narrow, joined, two floors; iron lace on both; a parapet with an urn; every one its own colour
    k=Kit(); W=2.46; D=1.75; F0=.36; H1=2.42; H2=2.30; vz=1.05; C=[('#fff0cc','#3f6b5e','#c94f3f'),('#f2ab94','#fff3dd','#35586e'),('#abd3e0','#35506e','#e2a93c'),('#d9c3dd','#fff3dd','#6a4f7e')]; Y2=F0+H1+.18; YT=Y2+H2
    for i in range(n):
        q=Kit(); wall,ir,dr=C[i%4]; tr=WHITE; x0=(i-(n-1)/2)*W; dy=[0,.10,-.04,.06][i%4]; I=M((0,0,D)); s0=seed+i*11; wavy=lambda u,v:((u-.5)*W,F0-.4+v*(YT+.5-F0+.4),.012*math.sin(u*9+v*7+i)); q.add(sheet(8,16,wavy),PLASTER,wall,I,var=0,slot=1); q.add(sheet(8,14,lambda u,v:((u-.5)*W,F0-.4+v*(YT-.06-F0+.4),.0)),PLASTER,wall,M((0,0,-D),(0,PI,0)),var=0,slot=1); q_(q,M((0,0,D-.14),(0,PI,0)),-W/2,W/2,YT+.30,YT+1.03,0,PLASTER,wall,slot=1)
        for f,m in ((1,M((W/2,0,0),(0,HP,0))),(3,M((-W/2,0,0),(0,-HP,0)))):
            if (f==1 and i<n-1) or (f==3 and i>0): continue
            q.add(sheet(8,14,lambda u,v:((u-.5)*2*D,F0-.4+v*(YT+.36-F0+.4),0)),PLASTER,wall,m,var=0); band(q,m@M(((-vz/2 if f==1 else vz/2),0,.10)),2*D+vz+.1,F0-.02,.20,.14,'#c9b79d'); [sash(q,m@M(((-z if f==1 else z),y,.11)),w_,1.05,tr,tr,2,2,seed=s0) for z,y,w_ in ((-.92,Y2+1.25,.70),(.86,Y2+1.25,.70),(-.92,F0+1.35,.66),(.86,F0+1.35,.66))]; band(q,m@M(((-vz/2 if f==1 else vz/2),0,.10)),2*D+vz+.1,Y2-.10,.12,.12,tr)
        # the wall between two houses stands forward and up, with a scroll at each floor
        for s in ((1,-1) if i==0 else (1,)):
            xx=s*W/2; L=[(-D-.02,F0-.4),(D+vz+.10,F0-.4),(D+vz+.10,YT-.28),(D+vz-.10,YT+.02),(D+.12,YT+.36),(-D-.02,YT+.36)]; b1=slab([(z,y) for z,y in L],.09,.03,0,1); other=C[(i+1)%4][0] if s>0 and i<n-1 else wall; q.add(b1,PLASTER,wall if s>0 else other,basis((xx,0,0),(0,0,1),(0,1,0),(-1,0,0)),var=0); q.add(b1,PLASTER,other if s>0 else wall,basis((xx,0,0),(0,0,1),(0,1,0),(1,0,0)),var=0)
            for y in (F0+H1+.05,YT-.20): q.add(box(.30,.12,.34,.03),STONE,'#fff3dd',M((xx,y,D+vz+.02)),var=0); FINE==0 and q.add(lathe([(.10,-.05),(.10,.05)],12),STONE,'#fff3dd',M((xx,y-.17,D+vz+.12),(0,0,0))@M(r=(0,0,HP)),var=0)
        iw=W-.18
        # ground floor: a door, a tall window; above: two pairs of glass doors
        pdoor(q,I@M((-.58,F0+.04,.02)),.78,1.66,dr,tr,s0,over=.28); sash(q,I@M((.52,F0+1.20,.02)),.80,1.36,tr,tr,2,3,seed=s0); [french(q,I@M((x,Y2+.04,.02)),.76,1.72,tr,tr,s0,None) for x in (-.56,.56)]
        # floors, posts, lace, roofs
        q.add(box(iw,.12,vz+.06,.02),STONE,'#d8cbb6',M((0,F0-.02,D+vz/2)),var=0); stones(q,M((0,0,D+vz)),iw,F0+.34,Col(),s0,2,.08,-.42,.42); q.add(box(iw,.13,vz+.04,.02),WOOD,tr,M((0,Y2-.06,D+vz/2)),var=0); f=M((0,0,D+vz-.05))
        lace(q,f@M((0,Y2,0)),iw-.04,.80,ir,.46); frieze(q,f@M((0,Y2-.12,0)),iw-.04,.30,ir,.38); frieze(q,f@M((0,YT-.36,0)),iw-.04,.30,ir,.38); rail(q,(.02,F0+.04,D+vz-.05),(iw/2,F0+.04,D+vz-.05),ir,.66,.20)
        q.add(box(iw,.10,.12,.02),WOOD,tr,M((0,YT-.33,D+vz-.04)),var=0); st=[['#c7d0cf','#8fb0ad'],['#e8d8c0','#b46a55'],['#cfd6d8','#6d8fa3'],['#e5dccb','#8d7a9b']][i%4]; bow=lambda x,s,z:(x,s,z-.20*max(0,1-s/.55)**2); m=plane((0,YT-.22,D+vz+.10),0,.42)
        for g in range(6): w=iw/6; iron(q,m@M(((g+.5)*w-iw/2,0,0)),w,(vz+.10)/math.cos(.42),[st[g%2]],s0+g,rows=1,ny=5,f=bow,p=.2) # striped, as they were painted
        # the parapet: a band of openings, a curved top, urns
        for y,h,d in ((YT+.44,.12,.26),(YT+.96,.13,.30)): band(q,I,W+.02,y,h,d,tr)
        q.add(sheet(6,3,lambda u,v:((u-.5)*W,YT+.40+v*.56,.03)),PLASTER,wall,I,var=0); [q.add(lathe([(.05,0),(.075,.05),(.045,.10),(.085,.22),(.045,.33),(.05,.36)],7),STONE,tr,I@M((x,YT+.50,.08)),var=0) if FINE==0 else q_(q,I,x-.05,x+.05,YT+.50,YT+.90,.09,STONE,tr) for x in np.linspace(-.95,.95,9) if abs(x)>.35 and FINE<3]
        a=[(-.62,0),(.62,0),(.60,.12)]+[(math.cos(t)*.44,.12+math.sin(t)*.42) for t in np.linspace(0,PI,(9,7,5,4)[FINE])]+[(-.60,.12)]; q.add(slab(a,.16,.035,0,1),PLASTER,tr,I@M((0,YT+1.0,-.05)),var=0); q.add(hard([([(-x,y,0) for x,y in a][::-1],0)]),PLASTER,tr,I@M((0,YT+1.0,-.05),(0,PI,0)),var=0) if FINE<3 else None; q.add(slab([(math.cos(t)*.26,.17+math.sin(t)*.25) for t in np.linspace(0,PI,9)],.05,.02),PLASTER,wall,I@M((0,YT+1.0,.10)),var=0); [q.add(ball(1,5,4),PLAIN,'#e6b34a',I@M((math.cos(t)*.0,YT+1.27,.16),(0,0,0),(.07,.07,.03)),var=0) for t in (0,)]
        for s in (1,-1): q.add(lathe([(.09,0),(.10,.04),(.04,.09),(.05,.13),(.13,.24),(.14,.31),(.11,.33),(.05,.36),(.03,.42),(0,.44)],10,(0,5)),STONE,tr,I@M((s*(W/2-.17),YT+1.02,.04)),var=0)
        iron(q,plane((0,YT-.05,-D-.12),PI,.17),W-.02,2*D/math.cos(.17),['#8b8f9c','#9aa0ab'],s0,rows=3); chimney(q,M((W/2-.32,0,-.7)),.56,.42,YT+.2,YT+1.62,['#d8b48e','#cda47c','#e2c19c'],s0,tr,pots=2)
        [q.add(box(.86,.17,.30,.03),STONE,'#d8cbb6',M((-.60,F0-.115-.16*j,D+vz+.11+.24*j)),var=.04) for j in range(2)]; back_(q,D,F0,Y2,tr,s0); pot(q,.75,D+vz+.32,s0,0,['#cf7a50','#5f93a8','#d9a441'][i%3])
        [p_.update(slot=1) for p_ in q if isinstance(p_['col'],str) and p_['col']==wall and wall!=tr]; k.put(q,M((x0,dy,0)))
    def climb(t): return np.array([-n*W/2-.11,.05+t*3.6,-1.52+.13*math.sin(t*7)]),np.array([-1.,0,0])
    ivy(k,climb,seed+3,80,.27,.06) if FINE<3 else q_(k,M((-n*W/2-.11,0,-1.52),(0,-HP,0)),-.25,.25,0,3.6,.02,LEAF,'#649a42'); FINE<2 and [blossom(k,basis(climb(R(j))[0]+np.array([-.12,.1*J(j),.26*J(j+5)]),(0,0,1),(0,1,0),(-1,0,0)),['#d9488f','#e76aa6','#f08cc0'][j%3],.11) for j in range((26,14,0,0)[FINE])]; shrub(k,-n*W/2-.32,.12,-1.45,.36,.36,.40,50,seed,['#d9488f','#e76aa6'])
    return old(k,.5,.6)
def townhouse(seed=17): return terrace(seed,1) # one of them alone, for a narrow place
def beach(seed=9,n=4): # boxes for bathing things: small, bright, each its own, on short legs in the sand
    k=Kit(); B=[('#f5c542','#ffffff','#2f8fb0'),('#3fb0b5','#fff3dd','#ef7d57'),('#ef7f6a','#fff3dd','#3d6fa8'),('#6a9fdc','#ffffff','#f5c542'),('#8cc98f','#fff3dd','#e0607e')]
    for i in range(n):
        q=Kit(); a,b,d=B[i%5]; X,Z,F0,T,R_=.86,1.05,.34,1.78,.86; wm=walls(X,Z); s0=seed+i*7; [bar(q,(sx*(X-.12),-.1,sz*(Z-.12)),(sx*(X-.12),F0,sz*(Z-.12)),.22,.22,WOOD,'#9a7a5c',(0,0,1)) for sx in (1,-1) for sz in (1,-1)]; q.add(box(2*X+.12,.14,2*Z+.12,.03),WOOD,b,M((0,F0+.02,0)),var=0)
        half=lambda y:X if y<F0+T-.09 else X*max(0,1-(y-F0-T+.09)/R_)
        for f in range(4):
            w=[X,Z][f%2]*2; g=f%2==0; y1=F0+T+(R_-.12 if g else -.08)
            if i%4 in (0,2): # upright stripes
                nn=(9 if f%2==0 else 11) if FINE<2 else 5; 
                for j in range(nn): xa,xb=(j/nn-.5)*w,((j+1)/nn-.5)*w; tp=lambda x:F0+T+(R_*(1-abs(x)/X)-.09 if g else -.09); e=.012; mid=[(xb-e,tp(xb-e))]+([(0,tp(0))] if xa<0<xb and g else [])+[(xa+e,tp(xa+e))]; q.add(slab([(xa+e,F0+.06),(xb-e,F0+.06)]+mid,.05,.014),WOOD,a if j%2==0 else (b if i%4==0 else a),wm[f],var=.05); 
            else: weather(q,wm[f],w,F0+.06,y1,a,s0+f,half=(half if g else None),h=.19)
        [q.add(box(.13,T,.13,.028),WOOD,b,M((sx*(X-.01),F0+T/2+.03,sz*(Z-.01))),var=0) for sx in (1,-1) for sz in (1,-1)]
        p=math.atan2(R_,X); ro=[['#e9e4d8','#d9d3c5'],['#f0ead9','#e2dbc8'],['#d6dcdc','#c6cecf'],['#e9e4d8','#dcd5c4']][i%4]; [iron(q,plane((s*(X+.13),F0+T-.11,0),s*HP,p),2*Z+.36,(X+.13)/math.cos(p),ro,s0+s,rows=1) for s in (1,-1)]; yt=F0+T-.11+(X+.13)*math.tan(p); roll(q,[(0,yt+.02,-Z-.20),(0,yt+.02,Z+.20)],.07,ro[1])
        [q.add(box(.10,.17,2*Z+.30,.022),WOOD,b,M((s*(X+.10),F0+T-.19,0)),var=0) for s in (1,-1)]
        for zz,ss in ((Z+.16,1),(-Z-.16,-1)): [q.add(sweep([(s*(X+.18),F0+T-.19,zz),(0,yt-.02,zz)],.17,.07,.022,up=(0,0,1)),WOOD,b,var=0) for s in (1,-1)]
        # its two doors, a small lintel, and what makes each one its own
        m=wm[0]@M((0,F0+.10,.05)); w=1.02; h=1.50; [q.add(slab([(s*w/2 if s>0 else -w/2,0),(w/2,0) if s<0 and 0 else (0 if s<0 else w/2,0),(0 if s<0 else w/2,h),(-w/2 if s<0 else 0,h)] if s<0 else [(.012,0),(w/2,0),(w/2,h),(.012,h)],.05,.016),WOOD,d,m,var=.03) for s in (1,-1)]
        for s in (1,-1):
            cx=s*w/4; [q.add(box(w/2-.08,.10,.05,.014,False),WOOD,b,m@M((cx,y,.065)),var=0) for y in (.14,h-.14)]; q.add(sweep([(cx-s*(w/4-.08),.18,.06),(cx+s*(w/4-.08),h-.18,.06)],.09,.045,.014,up=(0,0,1)),WOOD,b,m,var=0); q.add(box(.11,h+.05,.12,.026),WOOD,b,m@M((s*(w/2+.045),h/2,.03)),var=0)
        q.add(box(w+.34,.13,.17,.028),WOOD,b,m@M((0,h+.075,.05)),var=0); q.add(ball(.045,8,5),PLAIN,'#e6b34a',m@M((.09,h*.48,.09)),var=0); [q.add(box(.92,.16,.30,.024),WOOD,'#c99a68',M((0,F0-.13-.15*j,Z+.17+.24*j)),var=.08) for j in range(2)]
        gm=wm[0]@M((0,F0+T+.18,.06))
        if i%4==0: q.add(slab([(math.cos(t)*.17,math.sin(t)*.17) for t in np.linspace(0,TAU,13)[:-1]],.05,.016),WOOD,d,gm,var=0); [q.add(sweep([(math.cos(t)*.20,math.sin(t)*.20,.03),(math.cos(t)*.30,math.sin(t)*.30,.03)],.055,.05,.012,up=(0,0,1)),WOOD,d,gm,var=0) for t in np.linspace(0,TAU,9)[:-1]] # a sun
        elif i%4==1 and FINE>1: q.add(slab([(math.cos(t)*.24,math.sin(t)*.24) for t in np.linspace(0,TAU,9)[:-1]],.05),PLAIN,'#ef5a4a',gm,var=0)
        elif i%4==1: q.add(_lathe([(.10,0),(.19,.03),(.24,0),(.19,-.03),(.10,0)],16),PLAIN,'#fff6e6',gm@M((0,.03,.05),(HP,0,0)),var=0); [q.add(_lathe([(.095,-.045),(.25,-.0),(.19,.045),(.095,.045)],5 if FINE==0 else 3,(),t-.26,t+.26),PLAIN,'#ef5a4a',gm@M((0,.03,.05),(HP,0,0)),var=0) for t in (0,HP,PI,-HP)] # a life ring
        elif i%4==2: # a fish
            q.add(slab([(-.24,0),(-.12,-.11),(.06,-.12),(.20,-.03),(.33,-.14),(.31,0),(.33,.14),(.20,.03),(.06,.12),(-.12,.11)],.05,.016),WOOD,d,gm,var=0); q.add(ball(.022,6,4),PLAIN,'#ffffff',gm@M((-.13,.03,.055)),var=0)
        else: # a shell
            q.add(slab([(-.07,-.13),(.07,-.13)]+[(math.cos(t)*.22,-.02+math.sin(t)*.19) for t in np.linspace(-.15,PI+.15,11)],.05,.016),WOOD,d,gm,var=0); [q.add(sweep([(0,-.12,.055),(math.cos(t)*.19,-.02+math.sin(t)*.16,.055)],.022,.02,.005,up=(0,0,1)),WOOD,b,gm,var=0) for t in np.linspace(.4,PI-.4,5)]
        k.put(q,M(((i-(n-1)/2)*2.42,[0,.07,-.03,.05][i%4],[0,-.10,.05,-.04][i%4]),(0,[.02,-.015,.02,-.02][i%4],[.008,-.010,.006,-.008][i%4])))
    k.add(slab([(math.cos(t)*.20*(1+.35*math.cos(2*t))*.9,1.02+math.sin(t)*1.02) for t in np.linspace(0,TAU,(17,13,9,7)[FINE])[:-1]],.07,.022,0,1),PLAIN,'#fff3dd',M((.02,-.04,1.42),(-.06,.10,.06)),var=0); k.add(sweep([(0,.08,.075),(0,1.96,.075)],.06,.012,.003,up=(0,0,1)),PLAIN,'#ef5a4a',M((.02,-.04,1.42),(-.06,.10,.06)),var=0) # a board leaning between two of them
    [tuft(k,x,z,seed+x,8,.5) for x,z in ((-4.75,.9),(-2.5,1.3),(4.7,.7),(3.55,-1.1),(-3.6,-1.2),(0,-1.2))]; return k
def homestead(seed=11): # long and low, a roof that breaks over a verandah all round, sandstone, a tank
    k=Kit(); tin=['#bac4c3','#c3cbc9','#b3bebe','#c2c4bb']; tr=WHITE; gr='#5b7f5e'; c=Col(wood=gr,accent=tr,stone=['#e0b784','#d6a872','#e8c597','#cf9f6b'],joint='#b98d63'); X,Z=2.25,1.35; v=1.18; F0=.38; T=2.42; wm=walls(X,Z); ex,ez=X+v,Z+v
    # a deck of boards all round on low stone
    deck(k,-ex,ex,Z,ez,F0+.02,28,'#b98b61'); deck(k,-ex,ex,-ez,-Z,F0+.02,28,'#b98b61'); [deck(k,a,b,-Z,Z,F0+.02,5,'#b98b61') for a,b in ((-ex,-X),(X,ex))]; [k.add(box(l,.17,.09,.024),WOOD,gr,M(p,(0,a,0)),var=0) for l,p,a in ((2*ex,(0,F0-.10,ez),0),(2*ex,(0,F0-.10,-ez),0),(2*ez,(ex,F0-.10,0),HP),(2*ez,(-ex,F0-.10,0),HP))]
    for x in np.linspace(-ex+.15,ex-.15,6):
        for z in (ez-.12,-ez+.12): k.add(box(.34,.44,.30,.05),STONE,pick(c.stone,x),M((x,.05,z)),var=.06)
    for z in np.linspace(-ez+.9,ez-.9,3):
        for x in (ex-.12,-ex+.12): k.add(box(.30,.44,.34,.05),STONE,pick(c.stone,z),M((x,.05,z)),var=.06)
    k.add(box(2*ex-.6,.3,2*ez-.6,.02),PLAIN,'#3b3034',M((0,.12,0)),var=0)
    n0=len(k); [stones(k,wm[f],w,T,c,seed+f*5,(8 if FINE else 7),.10,F0,.50 if FINE else .62) for f,w in enumerate((2*X,2*Z,2*X,2*Z))]; [q.update(slot=1) for q in k[n0:]]; [quoins(k,sx*X,sz*Z,F0+.02,F0+T-.02,Col(stone=['#f0dcb4','#e8d0a2','#f4e4c2','#e2c795']),seed+sx+sz*2,sx,sz) for sx in (1,-1) for sz in (1,-1)]
    pdoor(k,wm[0]@M((0,F0+.03,.10)),.94,1.70,'#b5493a',tr,seed,over=.28); [french(k,wm[0]@M((x,F0+.04,.10)),.84,1.84,tr,tr,seed+x,gr) for x in (-1.42,1.42)]; [french(k,wm[2]@M((x,F0+.04,.10)),.84,1.84,tr,tr,seed+x,gr) for x in (-1.30,0,1.30)]; [sash(k,wm[f]@M((x,F0+1.32,.09)),.76,1.10,tr,tr,2,2,seed=x) for f in (1,3) for x in (-.62,.62)]
    # verandah: posts, a rail, brackets, a wide low roof; then a step up to the steep one
    y1=F0+1.98; gx=[-ex+.12,-1.75,-.72,.72,1.75,ex-.12]; gz=[ez-.12,0.75,-.75,-ez+.12]; P=[(x,ez-.12) for x in gx]+[(ex-.12,z) for z in gz[1:]]+[(x,-ez+.12) for x in gx[::-1][1:]]+[(-ex+.12,z) for z in gz[::-1][1:-1]]; [pole(k,x,z,F0+.02,y1,gr,.15) for x,z in P]
    for i,(a,b) in enumerate(zip(P,P[1:]+P[:1])):
        d=unit((b[0]-a[0],0,b[1]-a[1])); A,B=np.array([a[0],y1,a[1]]),np.array([b[0],y1,b[1]]); k.add(sweep([A+(0,.03,0),B+(0,.03,0)],.14,.15,.026),WOOD,gr,var=0); [knee(k,p+s*d*.06+np.array([0,-.03,0]),d*s,gr,.32,0) for p,s in ((A,1),(B,-1))]
        if not(a[1]==b[1]>0 and a[0]==-.72) and not (a[1]==b[1]<0 and a[0]==.72): rail(k,(a[0],F0+.03,a[1]),(b[0],F0+.03,b[1]),tr,.68,cross=1,top=gr)
    skirt(k,X+.02,Z+.02,ex+.26,ez+.26,y1+.12,F0+T+.16,tin,seed+1,tin[2],tr); hip(k,2*X+.62,2*Z+.62,F0+T+.24,1.62,tin,seed+3,tin[2],tr)
    # rust where the sheets meet, as old iron has
    [chimney(k,M((x,0,-.1)),.62,.50,F0+T+.7,F0+T+2.55,['#d9ad7c','#cfa06d','#e3bd90'],seed+x,'#f0dcb4',pots=1) for x in (-1.75,1.75)]
    tank(k,M((ex+.95,0,-.75)),.72,1.55,.62,['#aebab9','#c3cbc8'],'#8a6a4c'); hose(k,[(ex+.24,y1+.06,-.75),(ex+.42,y1+.02,-.75),(ex+.62,y1+.0,-.75),(ex+.72,2.42,-.75)],'#9fabaa')
    [k.add(box(1.34,.14,.28,.03),WOOD,'#b98b61',M((0,F0-.13-.15*j,ez+.16+.26*j)),var=.06) for j in range(2)]
    # a bench, a milk can, wheat coloured grass
    bx=-1.25; [k.add(box(1.0,.06,.11,.016),WOOD,'#c99a68',M((bx+.0,F0+.44,Z+.36+j*.125)),var=.10) for j in range(3)] if 0 else None
    k.add(lathe([(.17,0),(.18,.03),(.18,.36),(.10,.50),(.10,.58),(.14,.60),(.14,.64),(0,.66)],12,(0,5)),PLAIN,'#c3ccca',M((1.15,F0+.02,ez-.42)),var=0); pot(k,-1.15,ez-.42,seed,F0+.02,'#c9764e',('#e0466a','#ffffff'))
    [tuft(k,x,z,seed+x,10,.62,('#d9b768','#c9a552','#a9a860')) for x,z in ((-3.75,2.7),(-2.5,2.95),(2.6,2.95),(3.8,2.5),(4.9,.35),(-3.9,-1.6))]; [shrub(k,x,.10,z,.38,.34,.28,50,seed,['#f6c445','#ffffff','#f0a030'],.085,.14) for x,z in ((-1.9,ez+.38),(1.9,ez+.38))]
    return old(k,.5,.8)

NAMES='queenslander federation terrace townhouse beach homestead'.split()
def made(name,l): # one house in one fineness; what is thinner than a hand is not worth a face from afar
    fine(l); k=globals()[name](); thin=(0,.012,.05,.19)[l]; k[:]=[p for p in k if p.get('keep') or sorted(np.ptp(p['L'],axis=0))[1]>thin]; return k
