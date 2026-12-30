"""iron.py : what Australian houses are made of, in the painted style: corrugated iron, weatherboards, big bricks, verandah posts, rails and fretwork, iron lace, outside stairs, stumps and battens, tanks (chunky.py is the workshop, parts.py has the rest)."""
from parts import *
WHITE='#fff3dd'
def plane(o,yaw,pitch): return M(o,(0,yaw,0))@M(r=(-(HP-pitch),0,0)) # a roof: x along the eave, y up the slope, z out; o the middle of its eave
def iron(kit,m,w,S,cols,seed,left=0,right=0,p=.20,h=.036,rows=2,ny=1,f=None,under='#6b5a50'):
    """corrugated iron, thick enough to be seen from afar, in sheets of four waves. left, right: how far in its slanting ends run (hips). f(x,s,z): bent (a bullnose), else flat"""
    f=f or (lambda x,s,z:(x,s,z)); n=max(1,round(w/p)); q=w/n; top=lambda x:S*max(0,min(1,(x+w/2)/left if left else 1,(w/2-x)/right if right else 1))
    for r in range(rows):
        a,b=S*r/rows-(.05 if r else 0),S*(r+1)/rows; lift=.018*(rows-1-r)
        for g in range(0,n,4):
            L=[];U=[]
            for i in range(g,min(n,g+4)):
                x0=-w/2+i*q; X=[(x0,0),(x0+q*.18,h),(x0+q*.52,h),(x0+q*.70,0),(x0+q,0)]
                for k in range(4):
                    (xa,za),(xb,zb)=X[k],X[k+1]; ta,tb=min(b,top(xa)),min(b,top(xb))
                    if ta<=a and tb<=a: continue
                    ta,tb=max(a,ta),max(a,tb)
                    for j in range(ny): s=lambda t,j=j:a+(t-a)*j/ny; e=lambda t,j=j:a+(t-a)*(j+1)/ny; Q=[(xa,s(ta),za+lift),(xb,s(tb),zb+lift),(xb,e(tb),zb+lift),(xa,e(ta),za+lift)]; L.append(([f(*v) for v in Q],(.55,1.,.25,0)[(k+3)%4] if k!=1 else .85)); U+=[(v[0],v[1]) for v in Q]
                    if r==0 or True: Q=[(xa,a,-.012+lift),(xb,a,-.012+lift),(xb,a,zb+lift),(xa,a,za+lift)]; L.append(([f(*v) for v in Q],.7)); U+=[(v[0],v[2]) for v in Q]
            if L: V,F,E=hard(L); kit.add((V,F,E,np.array(U)),TILE,pick(cols,seed+g*1.7+r*5.1),m,var=.07)
    k=max(2,round(w/.8)); K_=max(ny,2) # its underside
    V=[];F=[]
    for i in range(k+1):
        x=-w/2+w*i/k
        for j in range(K_+1): V.append(f(x,top(x)*j/K_,-.035))
    for i in range(k):
        for j in range(K_): a=i*(K_+1)+j; b=a+K_+1; F+=[(a,b+1,b),(a,a+1,b+1)]
    kit.add((np.array(V,float),np.array(F),np.zeros(len(F))),WOOD,under,m,var=0)
def roll(kit,P,r,col,n=8): kit.add(tube(P,r,n),TILE,col,var=.04)
def gutter(kit,P,col,w=.13,h=.15,up=(0,1,0)): kit.add(sweep(P,w,h,.026,up=up),WOOD,col,var=.03)
def ring_(x,z,y): return [(-x,y,z),(x,y,z),(x,y,-z),(-x,y,-z)]
def eaves(kit,x,z,y,col,**o): R4=ring_(x,z,y); [gutter(kit,[R4[i],R4[(i+1)%4]],col,**o) for i in range(4)]
def hip(kit,L,D,y,rise,cols,seed,cap,fascia=None,at=(0,0),rows=3): # four slopes to a short ridge
    run=D/2; pitch=math.atan2(rise,run); S=math.hypot(run,rise); ox,oz=at
    for yaw,w,d in ((0,L,D/2),(HP,D,L/2),(PI,L,D/2),(-HP,D,L/2)): iron(kit,plane((ox+math.sin(yaw)*d,y,oz+math.cos(yaw)*d),yaw,pitch),w,S,cols,seed+yaw,run,run,rows=rows)
    e=(L-D)/2; T=[(ox-e,y+rise+.04,oz),(ox+e,y+rise+.04,oz)]; roll(kit,[(T[0][0]-.05,T[0][1],oz),(T[1][0]+.05,T[1][1],oz)] if e>.05 else [(ox-.06,y+rise+.04,oz),(ox+.06,y+rise+.04,oz)],.085,cap)
    for sx in (1,-1):
        for sz in (1,-1): roll(kit,[(ox+sx*L/2,y+.03,oz+sz*D/2),(ox+sx*max(e,.0),y+rise+.04,oz)],.070,cap)
    if fascia: [gutter(kit,[(ox+a[0],a[1],oz+a[2]),(ox+b[0],b[1],oz+b[2])],fascia) for a,b in zip(ring_(L/2-.03,D/2-.03,y-.04),ring_(L/2-.03,D/2-.03,y-.04)[1:]+ring_(L/2-.03,D/2-.03,y-.04)[:1])]
    return T
def skirt(kit,x0,z0,x1,z1,y0,y1,cols,seed,cap,fascia,bull=0,sides=(0,1,2,3)): # a verandah's roof round a house: from the eave (x1,z1,y0) up to the wall (x0,z0,y1)
    for i,(yaw,w,d,run,side) in enumerate(((0,2*x1,z1,z1-z0,x1-x0),(HP,2*z1,x1,x1-x0,z1-z0),(PI,2*x1,z1,z1-z0,x1-x0),(-HP,2*z1,x1,x1-x0,z1-z0))):
        if i not in sides: continue
        r=y1-y0; S=math.hypot(run,r); iron(kit,plane((math.sin(yaw)*d,y0,math.cos(yaw)*d),yaw,math.atan2(r,run)),w,S,cols,seed+i*7,side,side,rows=1)
    for sx in (1,-1):
        for sz in (1,-1): roll(kit,[(sx*x1,y0+.03,sz*z1),(sx*x0,y1+.03,sz*z0)],.062,cap)
    eaves(kit,x1-.03,z1-.03,y0-.04,fascia)
def weather(kit,m,w,y0,y1,col,seed,half=None,h=.205,hole=None): # weatherboards, each over the next
    y=y0; i=0; half=half or (lambda y:w/2)
    while y<y1-.02:
        t=min(y+h,y1); a,b=half(y),half(t); cuts=[-1,.5*J(seed+i*1.3),1] if a>1.1 else [-1,1]
        if a<.03: break
        for u,v in zip(cuts,cuts[1:]): g=.006; Q=[(u*a+g,y,.042),(v*a-g,y,.042),(v*b-g,t+.01,.004),(u*b+g,t+.01,.004)]; kit.add(hard([(Q,0),([(u*a+g,y,-.0),(v*a-g,y,-.0),(v*a-g,y,.042),(u*a+g,y,.042)],.2),([(u*a+g,y,.0425),(v*a-g,y,.0425),(v*a-g,y+.028,.038),(u*a+g,y+.028,.038)],1)]),WOOD,col,m,var=.055)
        y=t; i+=1
def bricks(kit,m,w,y0,y1,cols,seed,half=None,h=.165,l=.40,joint='#d9b79a'):
    half=half or (lambda y:w/2); n=round((y1-y0)/h); h=(y1-y0)/n
    kit.add(sheet(6,8,lambda u,v:((2*u-1)*half(y0+v*(y1-y0)),y0+v*(y1-y0),0)),PLASTER,joint,m,var=0)
    for j in range(n):
        y=y0+j*h; a=min(half(y),half(y+h)); x=-a-(l/2 if j%2 else 0)*1.; i=0
        while x<a-.04:
            q=seed+j*17.3+i*2.9; x0,x1=max(-a,x),min(a,x+l); x+=l; i+=1
            if x1-x0<.07: continue
            d=.030+.018*R(q); g=.012; b=.014; A,B,C_,D_=x0+g,x1-g,y+g,y+h-g; O=[(A,C_,0),(B,C_,0),(B,D_,0),(A,D_,0)]; I=[(A+b,C_+b,d),(B-b,C_+b,d),(B-b,D_-b,d),(A+b,D_-b,d)]; kit.add(hard([(I,0)]+[([O[k],O[(k+1)%4],I[(k+1)%4],I[k]],(.3,.5,1,.5)[k]) for k in range(4)]),STONE,pick(cols,q+1),m,var=.10)
def band(kit,m,w,y,h,d,col,mat=STONE,c=.03): kit.add(box(w,h,d,c),mat,col,m@M((0,y,d/2-.05)),var=.03)
def pole(kit,x,z,y0,y1,col,t=.15,foot=None,turned=0): # a verandah post: square, or turned round in its middle
    if not turned: kit.add(sweep([(x,y0,z),(x,(y0+y1)/2,z),(x,y1,z)],t,t,.03,up=(0,0,1)),WOOD,col,var=.04)
    else:
        a,b=y0+.80,y1-.42; [kit.add(sweep([(x,u,z),(x,v,z)],t,t,.03,up=(0,0,1)),WOOD,col,var=.03) for u,v in ((y0,a),(b,y1))]; l=b-a; kit.add(lathe([(t*.42,a-.02),(t*.62,a+.05),(t*.40,a+.10),(t*.52,a+l*.32),(t*.38,b-.12),(t*.60,b-.06),(t*.42,b+.02)],10,(0,1,4,5)),WOOD,col,M((x,0,z)),var=.03)
    kit.add(box(t+.09,.14,t+.09,.03),WOOD,foot or col,M((x,y0+.07,z)),var=.03); kit.add(box(t+.08,.08,t+.08,.024),WOOD,col,M((x,y1-.34,z)),var=.03)
def knee(kit,p,d,col,r=.36,ring=1): # a fretted bracket between post and beam: p the inner corner, d which way along the beam
    p=np.array(p,float); d=unit(d); C=p+d*r-np.array([0,r,0]); n=np.cross(d,(0,1,0)); A=[C-d*math.cos(t)*r+np.array([0,math.sin(t)*r,0]) for t in np.linspace(0,HP,6)]; kit.add(sweep(A,.075,.085,.018,up=n),WOOD,col,var=0)
    if ring: c=p+d*r*.24-np.array([0,r*.24,0]); q=r*.17; kit.add(sweep([c+d*math.cos(t)*q+np.array([0,math.sin(t)*q,0]) for t in np.linspace(0,TAU+TAU/10,12)],.045,.07,.012,up=n,caps=False),WOOD,col,var=0)
def rail(kit,A,B,col,h=.78,gap=.17,cross=0,y0=.10,top=None): # between two posts: turned sticks, or crossed ones
    A,B=np.array(A,float),np.array(B,float); l=np.linalg.norm(B-A); d=(B-A)/l; s=np.cross((0,1,0),d); up=np.array([0,1.,0]); kit.add(sweep([A+up*h,B+up*h],.15,.09,.024,up=s),WOOD,top or col,var=.03); kit.add(sweep([A+up*y0,B+up*y0],.09,.08,.02,up=s),WOOD,col,var=.03)
    if cross:
        n=max(1,round(l/.80))
        for i in range(n): a,b=A+d*l*(i/n)+d*.02,A+d*l*((i+1)/n)-d*.02; kit.add(sweep([a+up*y0,b+up*(h-.04)],.065,.055,.014,up=s),WOOD,col,var=.03); kit.add(sweep([b+up*y0+s*.015,a+up*(h-.04)+s*.015],.065,.055,.014,up=s),WOOD,col,var=.03); i and kit.add(sweep([A+d*l*i/n+up*y0,A+d*l*i/n+up*h],.07,.07,.016,up=s),WOOD,col,var=.03)
    else: n=max(2,round(l/gap)); [kit.add(sweep([A+d*l*i/n+up*y0,A+d*l*i/n+up*(h-.02)],.062,.062,.014,up=s),WOOD,col,var=.05) for i in range(1,n)]
def stairs(kit,m,w,H,n,col,side,run=.27,h=.78): # down to +z from (0,H,0): open treads between two strings, a rail on each side
    k=Kit(); 
    for i in range(n): y=H-(i+1)*H/(n+1); k.add(box(w-.02,.085,run+.07,.024),WOOD,col,M((0,y-.04,(i+.5)*run),(0,0,.006*J(i*3.1))),var=.09)
    Z=(n+.15)*run
    for s in (1,-1):
        x=s*(w/2+.04); k.add(sweep([(x,H-.10,-.02),(x,-.02,Z)],.10,.30,.026,up=(0,.8,.6)),WOOD,side,var=.03); [k.add(sweep([(x,y0,z),(x,y1,z)],.13,.13,.026,up=(0,0,1)),WOOD,side,var=.03) for y0,y1,z in ((-.05,h+.14,Z-.04),)]; k.add(ball(.10,9,6),WOOD,side,M((x,h+.22,Z-.04)),var=0)
        a,b=np.array([x,H+h,0]),np.array([x,h+.02,Z-.04]); k.add(sweep([a,b],.12,.085,.022,up=(0,.8,.6)),WOOD,side,var=.03); [k.add(sweep([a+(b-a)*t-np.array([0,h-.06,0]),a+(b-a)*t],.055,.055,.012,up=(1,0,0)),WOOD,side,var=.04) for t in np.linspace(0,1,max(3,n))[1:-1]]
    kit.put(k,m)
def stump(kit,x,z,h,col='#7a5a44'): kit.add(sweep([(x,-.1,z),(x,h-.05,z)],.22,.22,.035,up=(0,0,1)),WOOD,col,var=.10); kit.add(lathe([(.05,h-.09),(.22,h-.075),(.20,h-.04),(0,h-.03)],10,(1,)),PLAIN,'#9fa7ab',M((x,0,z)),var=.05) # with its little iron cap
def battens(kit,A,B,h,col,seed,gap=.155,w=.075): # upright slats round the room below
    A,B=np.array(A,float),np.array(B,float); l=np.linalg.norm(B-A); d=(B-A)/l; s=np.cross(d,(0,1,0)); n=round(l/gap)
    for i in range(n): p=A+d*(i+.5)*l/n; kit.add(sweep([p+np.array([0,.09+.02*R(seed+i),0]),p+np.array([0,h,0])],w,.045,.012,up=s),WOOD,col,var=.08)
    for y in (.28,h-.18): kit.add(sweep([A-s*.05+np.array([0,y,0]),B-s*.05+np.array([0,y,0])],.05,.09,.014),WOOD,col,var=.05)
def panes(k,m,w,h,nx,ny,bar,glass=None,t=.045): # glass with real bars; glass: colours for the upper row
    pane(k,m@M((0,0,.02)),[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],Col(),1)
    for i in range(1,nx): k.add(box(t,h,.06,.012,False),WOOD,bar,m@M((w*(i/nx-.5),0,.045)),var=0)
    for i in range(1,ny): k.add(box(w,t,.055,.012,False),WOOD,bar,m@M((0,h*(i/ny-.5),.045)),var=0)
    if glass:
        for i in range(nx): q=w/nx; x=w*((i+.5)/nx-.5); y=h*(1-.5/ny)-h/2; k.add(hard([([(x-q/2,y-h/ny/2,.028),(x+q/2,y-h/ny/2,.028),(x+q/2,y+h/ny/2,.028),(x-q/2,y+h/ny/2,.028)],0)]),GLASS,glass[i%len(glass)],m,var=0)
def sash(kit,m,w,h,trim,bar,nx=2,ny=2,glass=None,sill=1,head=1,t=.12,hood=None,seed=1): # a square window in a thick painted frame
    k=Kit(); I=M(); panes(k,I,w,h,nx,ny,bar,glass)
    for s in (1,-1): k.add(box(t,h+.05,.16,.028,False),WOOD,trim,M((s*(w/2+t*.45),0,.05)),var=.03)
    k.add(box(w+2*t+.10,.13,.20,.03),WOOD,trim,M((0,h/2+.065,.07)),var=.03) if head else None; sill and k.add(box(w+2*t+.16,.10,.28,.03),WOOD,trim,M((0,-h/2-.05,.10),(.04,0,0)),var=.03)
    if hood: # a little iron roof over it on two brackets, as the sun stands high there
        a=.62; q=Kit(); W=w+.62; iron(q,plane((0,h/2+.10,.56),0,a),W,.66,hood,seed,rows=1,p=.17); k.put(q)
        for s in (1,-1): x=s*(W/2-.07); k.add(sweep([(x,h/2+.46,.03),(x,h/2-.18,.03)],.075,.075,.016,up=(0,0,1)),WOOD,trim,var=0); k.add(sweep([(x,h/2-.14,.05),(x,h/2+.02,.33),(x,h/2+.10,.50)],.065,.065,.016,up=(1,0,0)),WOOD,trim,var=0); k.add(hard([([(x,h/2+.12,.52),(x,h/2+.50,.03),(x,h/2+.10,.03)],0),([(x,h/2+.10,.03),(x,h/2+.50,.03),(x,h/2+.12,.52)],0)]),WOOD,trim,var=0)
    kit.put(k,m)
def pdoor(kit,m,w,h,col,trim,seed,light=None,over=.34): # a panelled door, a step, a pane over it
    k=Kit(); t=.14; H=h+(over+.10 if over else 0)
    k.add(box(w,h,.08,.012,False),WOOD,col,M((0,h/2,.03)),var=0); 
    for s in (1,-1):
        for y,l in ((h*.24,h*.30),(h*.68,h*.40)):
            if light and y>h/2: panes(k,M((s*w*.235,y,.065)),w*.33,l,1,2,trim,light); k.add(sweep([(s*w*.235+a*(w*.165+.02),y+b*(l/2+.02),.085) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1),(1,-1))],.045,.05,.012,up=(0,0,1),caps=False),WOOD,col,var=0)
            else: k.add(slab([(-w*.17,-l/2),(w*.17,-l/2),(w*.17,l/2),(-w*.17,l/2)],.045,.03),WOOD,col,M((s*w*.235,y,.065)),var=.05)
    k.add(ball(.055,9,6),PLAIN,'#e6b34a',M((w*.41,h*.47,.13)),var=0)
    if over: panes(k,M((0,h+.08+over/2,.03)),w,over,3,1,trim,light or ['#f2b84b','#d9604f','#5f9e7d'])
    k.add(box(w,.09,.16,.02),WOOD,trim,M((0,h+.045,.06)),var=0) if over else None
    for s in (1,-1): k.add(box(t,H+.04,.19,.03),WOOD,trim,M((s*(w/2+t*.46),H/2,.06)),var=.03)
    k.add(box(w+2*t+.16,.14,.24,.03),WOOD,trim,M((0,H+.07,.08)),var=.03); k.add(box(w+.30,.09,.30,.03),STONE,'#c9bca9',M((0,.03,.12)),var=0); kit.put(k,m)
def french(kit,m,w,h,trim,bar,seed,shut=None): # two glass doors, with shutters beside them if one likes
    k=Kit(); 
    for s in (1,-1): panes(k,M((s*w/4,h*.60,.02)),w/2-.12,h*.70,2,3,bar); k.add(box(w/2-.02,h*.22,.09,.016,False),WOOD,trim,M((s*w/4,h*.12,.02)),var=.03); [k.add(box(.07,h,.10,.016,False),WOOD,trim,M((s*w/4+a*(w/4-.035),h/2,.03)),var=0) for a in (1,-1)]
    for s in (1,-1): k.add(box(.12,h+.05,.18,.03),WOOD,trim,M((s*(w/2+.055),h/2,.05)),var=.03)
    k.add(box(w+.36,.13,.22,.03),WOOD,trim,M((0,h+.065,.07)),var=0)
    if shut:
        for s in (1,-1):
            q=M((s*(w/2+.13),0,.06),(0,-s*.16,0))@M((s*w*.23,0,0)); k.add(box(w*.44,h,.05,.014,False),WOOD,shut,q@M((0,h/2,0)),var=.03); [k.add(box(w*.34,.045,.05,.012,False),WOOD,shut,q@M((0,y,.03),(.5,0,0)),var=.10) for y in np.arange(.16,h-.08,.115)]
    kit.put(k,m)
def scroll(P0,r,turns,s=1,n=14,a0=0): return [(P0[0]+s*math.cos(a0+TAU*turns*i/(n-1))*r*(1-.62*i/(n-1)),P0[1]+math.sin(a0+TAU*turns*i/(n-1))*r*(1-.62*i/(n-1))) for i in range(n)]
def lace(kit,m,w,h,col,cell=.40): # a balcony's iron lace: rings, scrolls and leaves between two rails; cast thick
    k=Kit(); n=max(1,round(w/cell)); q=w/n; T=lambda P,r=.020:k.add(tube([(x,y,0) for x,y in P],r,6),PLAIN,col,var=0)
    k.add(box(w,.085,.13,.024),PLAIN,col,M((0,h,0)),var=0); k.add(box(w,.05,.06,.014),PLAIN,col,M((0,.07,0)),var=0); k.add(box(w,.032,.045,.01),PLAIN,col,M((0,h-.13,0)),var=0)
    for i in range(n+1): T([(-w/2+i*q,.05),(-w/2+i*q,h)],.022)
    for i in range(n):
        x=-w/2+(i+.5)*q; y=.07+(h-.20)*.5; r=q*.24; T([(x+math.cos(a)*r,y+math.sin(a)*r) for a in np.linspace(0,TAU,11)]); T([(x+math.cos(a)*q*.42,h-.065+math.sin(a)*.0) for a in (0,PI)],.012)
        for sx in (1,-1):
            for sy in (1,-1): T([(x,y+sy*r),(x+sx*q*.16,y+sy*(r+.05)),(x+sx*q*.33,y+sy*(r+.035)),(x+sx*q*.40,y+sy*r*.55),(x+sx*q*.30,y+sy*r*.35)],.017)
        k.add(ball(1,8,5),PLAIN,col,M((x,y,0),(0,0,0),(r*.46,r*.46,.03)),var=0); [T([(x,y+s*r),(x,y+s*(h-.20)*.5)],.017) for s in (1,-1)]; k.add(ball(.034,6,4),PLAIN,col,M((x,h-.065,0)),var=0)
    kit.put(k,m)
def frieze(kit,m,w,h,col,cell=.34): # hangs under the beam: a band of rings, and below it points like lace; m: the middle of its upper edge
    k=Kit(); n=max(2,round(w/cell)); q=w/n; T=lambda P,r=.018:k.add(tube([(x,y,0) for x,y in P],r,6),PLAIN,col,var=0); b=h*.52
    k.add(box(w,.045,.055,.012),PLAIN,col,M((0,-.02,0)),var=0); k.add(box(w,.035,.05,.010),PLAIN,col,M((0,-b,0)),var=0)
    for i in range(n):
        x=-w/2+(i+.5)*q; r=min(q,b)*.36; T([(x+math.cos(a)*r,-b/2+math.sin(a)*r) for a in np.linspace(0,TAU,9)],.016); T([(x-q/2,-.03),(x-r*.7,-b/2+r*.7)],.014); T([(x+q/2,-.03),(x+r*.7,-b/2+r*.7)],.014)
        T([(x-q*.48,-b),(x-q*.36,-h*.80),(x,-h*1.0),(x+q*.36,-h*.80),(x+q*.48,-b)],.018); k.add(ball(.030,6,4),PLAIN,col,M((x,-h*1.02,0)),var=0); T([(x,-b),(x,-h)],.014)
    for s in (1,-1): # the corners come farther down
        X=s*w/2; T([(X-s*.03,-h*.7),(X-s*.05,-h*1.9)],.02); T([(X-s*.05,-h*1.9),(X-s*.16,-h*1.65),(X-s*.32,-h*1.15),(X-s*.52,-h*.95)],.020); T([(X-s*(.17+math.cos(a)*.07),-h*1.18+math.sin(a)*.07) for a in np.linspace(0,TAU,9)],.016)
    kit.put(k,m)
def chimney(kit,m,w,d,y0,y1,cols,seed,cap='#f3e3c4',pots=2): # tall, of brick, with bands and pots
    for a,l,b in ((0,w,d),(HP,d,w),(PI,w,d),(-HP,d,w)): bricks(kit,m@M((0,0,0),(0,a,0))@M((0,0,b/2)),l,y0,y1,cols,seed+a,l=.30)
    for y,g,h in ((y1-.42,.10,.09),(y1-.02,.12,.09),(y1+.07,.22,.10),(y1+.17,.10,.08)): kit.add(box(w+g,h,d+g,.026),STONE,cap if g>.11 else pick(cols,seed+y),m@M((0,y,0)),var=.04)
    for i in range(pots): kit.add(lathe([(.10,0),(.11,.03),(.085,.10),(.085,.30),(.12,.33),(.12,.39),(.08,.39),(.07,.2)],10,(0,1,3,4)),PLAIN,'#c9764e',m@M(((i-(pots-1)/2)*w*.48,y1+.20,0),(.03*J(i),0,.04*J(i+2))),var=.05)
def tank(kit,m,r,h,stand,cols,wood): # rain water: round iron on a timber stand, with a tap
    k=Kit(); [stump(k,sx*r*.68,sz*r*.68,stand,wood) for sx in (1,-1) for sz in (1,-1)]; n=round(2*r/.24); [k.add(box(.21,.09,2*r+.14,.02),WOOD,wood,M(((i-(n-1)/2)*.24,stand+.03,0)),var=.12) for i in range(n)]
    p=[];e=[]; y=0; b=round(h/.17); q=h/b
    for i in range(b): p+=[(r-.012,stand+.08+i*q),(r+.030,stand+.08+(i+.28)*q),(r+.030,stand+.08+(i+.62)*q)]; e.append(3*i+1)
    p.append((r-.012,stand+.08+h)); k.add(lathe(p,22,e),TILE,cols[0],var=0); k.add(lathe([(r-.03,stand+.07+h),(r+.07,stand+.05+h),(r+.08,stand+.11+h),(r*.5,stand+.24+h),(0,stand+.30+h)],16,(1,)),TILE,cols[1],var=0); k.add(tube([(0,stand+.24,r),(0,stand+.24,r+.12),(0,stand+.17,r+.16)],.028,6),PLAIN,'#d9a441',var=0); k.add(box(.12,.03,.04,.01),PLAIN,'#c04b3c',M((0,stand+.31,r+.09)),var=0); kit.put(k,m)
def hose(kit,P,col): kit.add(tube(P,.045,7),PLAIN,col,var=0) # a pipe down from the gutter
def tuft(kit,x,z,seed,n=9,h=.55,col=('#7d9a55','#93ad62','#6c8a4c')): # long grass leaves
    for i in range(n): a=i*2.4+seed; l=h*(.7+.5*R(seed+i)); d=np.array([math.sin(a),0,math.cos(a)]); s=np.array([math.cos(a),0,-math.sin(a)])*.035; p=np.array([x,0,z])+d*.05; q=p+d*l*.35+np.array([0,l*.75,0]); e=p+d*l*.85+np.array([0,l*.80,0]); kit.add(hard([([p-s,p+s,q+s,q-s],0),([q-s,q+s,e],0),([p+s,p-s,q-s,q+s],0),([q+s,q-s,e],0)]),LEAF,col[i%3],var=.10)
def pot(kit,x,z,seed,y=0,col='#cf7a50',fl=('#ffffff','#f0708e')): kit.add(lathe([(.13,0),(.14,.02),(.19,.26),(.215,.27),(.215,.33),(.18,.33),(.17,.28),(0,.28)],12,(0,2,4)),PLAIN,col,M((x,y,z)),var=0); bush(kit,M((x,y+.33,z)),.21,.21,.26,24,seed); [blossom(kit,M((x+.15*math.sin(j*1.05),y+.56+.05*(j%2),z+.15*math.cos(j*1.05)),(-.75,j*1.05,0)),fl[j%2],.07) for j in range(6)]
def walls(X,Z): return {0:M((0,0,Z)),1:M((X,0,0),(0,HP,0)),2:M((0,0,-Z),(0,PI,0)),3:M((-X,0,0),(0,-HP,0))}
def old(k,y0=.5,a=1.): # bent a little as one
    def f(V): V=V.copy(); y=np.clip(V[:,1]-y0,0,None); g=np.minimum(1,y)*a; x,z=V[:,0].copy(),V[:,2].copy(); V[:,0]+=g*.020*np.sin(z*1.2+y*.9+1); V[:,2]+=g*.018*np.sin(x*1.1+y); V[:,1]+=g*.022*np.sin(x*1.2+2); return V
    return k.bend(f)
