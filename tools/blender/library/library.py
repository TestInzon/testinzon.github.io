"""The library of "What's that verse again?" by morning light (where.html): one hall for the picture behind the page and for the podium.
   python library.py look OUT.png [cam] [w h samples]    a picture. cam: page, tall, open, party, sky
   python library.py bake OUTDIR [samples]               places3d/library.w3 : shapes with their light, one colour a corner
   Units are metres as the podium uses them: x to the right, y up, z towards whoever looks. The podium stands on the great open book at 0, 0, 0."""
import bpy, math, random, sys, struct, json, gzip, os, numpy as np
from mathutils import Vector
R=random.Random(7); PI=math.pi
def rgb(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (0,2,4))
STONE=rgb('#E6EAF2'); STONE2=rgb('#D3DDEC'); SILVER=rgb('#C9D3E2'); GOLD=rgb('#E8B84A'); BLUE=rgb('#BCD8F2'); CASE=rgb('#EDEAE4'); BACK=rgb('#7F93B5'); PAGE=rgb('#FFF9EA'); INKL=rgb('#C9B48A'); NAVY=rgb('#27407A')
BOOKS=[rgb(c) for c in ('#3E86CC','#5BA6E2','#93C8F0','#C3DFF5','#27569A','#E3B04A','#F3CF7A','#D2605F','#3FA58C','#8BCDB8','#8A9ACB','#F6EBD2','#E4EAF3','#F2EFE8','#EDA57C')]
V=[];F=[];C=[];S=[];G=[];X=[];SMALL=[0];O=[];OVER=[0]                      # points, faces, colour, smooth, own light
def add(vs,fs,col,smooth=False,glow=0.,cols=None):
    b=len(V); V.extend(vs)
    for i,f in enumerate(fs): F.append([b+k for k in f]); C.append(cols[i] if cols else col); S.append(smooth); G.append(glow); X.append(SMALL[0]); O.append(OVER[0])
def quad(a,b,c,d,col,n=1,m=1,glow=0.,fn=None):
    """a flat piece, cut into n by m, so that light and shade have somewhere to lie. Seen from where a b c d turn to the left"""
    a,b,c,d=map(Vector,(a,b,c,d)); vs=[]; fs=[]; cs=[]
    for j in range(m+1):
        for i in range(n+1): vs.append((a.lerp(b,i/n)).lerp(d.lerp(c,i/n),j/m))
    for j in range(m):
        for i in range(n): k=j*(n+1)+i; fs.append((k,k+1,k+n+2,k+n+1)); mid=(vs[k]+vs[k+n+2])/2; cs.append(tuple(fn(vs[q]) for q in (k,k+1,k+n+2,k+n+1)) if fn and glow else fn(mid) if fn else col)
    add([tuple(v) for v in vs],fs,col,False,glow,cs)
def box(x0,x1,y0,y1,z0,z1,col,faces='fblrtu',cut=1.2):
    n=lambda a,b:max(1,int(abs(b-a)/cut+.5))
    if 'f' in faces: quad((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1),col,n(x0,x1),n(y0,y1))
    if 'b' in faces: quad((x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0),col,n(x0,x1),n(y0,y1))
    if 'l' in faces: quad((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0),col,n(z0,z1),n(y0,y1))
    if 'r' in faces: quad((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),col,n(z0,z1),n(y0,y1))
    if 't' in faces: quad((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0),col,n(x0,x1),n(z0,z1))
    if 'u' in faces: quad((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),col,n(x0,x1),n(z0,z1))
def lathe(x,z,prof,n=20,close=True):
    """prof: (radius, height, colour of the ring that ends here)"""
    vs=[];fs=[];cs=[]
    for r,y,_ in prof:
        for i in range(n): a=i/n*2*PI; vs.append((x+math.cos(a)*r,y,z+math.sin(a)*r))
    for j in range(1,len(prof)):
        for i in range(n): k=(i+1)%n; fs.append(((j-1)*n+k,(j-1)*n+i,j*n+i,j*n+k)); cs.append(prof[j][2])
    add(vs,fs,None,True,0.,cs)
def ring(c,r,t,ax,col,n=48,m=8,glow=0.,a0=0,a1=2*PI):
    """a round rail: c its middle, r how wide, t how thick, ax: the two directions it lies in"""
    c=Vector(c); u,w=map(Vector,ax); q=u.cross(w); vs=[];fs=[]; shut=abs(a1-a0-2*PI)<1e-6; N=n if shut else n+1
    for i in range(N):
        a=a0+(a1-a0)*i/n; d=u*math.cos(a)+w*math.sin(a)
        for j in range(m): b=j/m*2*PI; vs.append(tuple(c+d*(r+math.cos(b)*t)+q*math.sin(b)*t))
    for i in range(n):
        for j in range(m): k=(i+1)%N; l=(j+1)%m; fs.append((i*m+j,k*m+j,k*m+l,i*m+l))
    add(vs,fs,col,True,glow)
def rod(a,b,r,col,n=8,glow=0.):
    a,b=Vector(a),Vector(b); d=(b-a).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); vs=[]
    for p in (a,b):
        for i in range(n): t=i/n*2*PI; vs.append(tuple(p+(u*math.cos(t)+w*math.sin(t))*r))
    add(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],col,True,glow)
def ball(c,r,col,n=14,glow=0.,sy=1.):
    m=n//2+2; vs=[];fs=[]
    for j in range(m+1):
        t=PI*j/m
        for i in range(n): a=i/n*2*PI; vs.append((c[0]+math.sin(t)*math.cos(a)*r,c[1]+math.cos(t)*r*sy,c[2]+math.sin(t)*math.sin(a)*r))
    for j in range(m):
        for i in range(n): k=(i+1)%n; fs.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    add(vs,fs,col,True,glow)

# ---- the hall ----
W=13.; BAY=6.; Z0=-19.; NB=8; SPR=12.; H0=7.2      # half its width, one bay, the back wall, bays, where the vault begins, height of the shelves
def T(side,u,y,out):
    """a place on a side wall: u along it (towards whoever looks), out: how far into the hall"""
    return (side*(W-out),y,u)
def wall(side,u0,u1,y0,y1,out,col,cut=.8,fn=None):
    n=max(1,int((u1-u0)/cut+.5)); m=max(1,int((y1-y0)/cut+.5)); a,b,c,d=T(side,u0,y0,out),T(side,u1,y0,out),T(side,u1,y1,out),T(side,u0,y1,out)
    quad(*((a,b,c,d) if side>0 else (b,a,d,c)),col,n,m,fn=fn)
def shelf(P,w,h,rows,dens=1.):
    """a bookcase w wide and h high; P(u, y, out) says where"""
    def f(u0,u1,y0,y1,o,col,n=1,m=1): quad(P(u0,y0,o),P(u1,y0,o),P(u1,y1,o),P(u0,y1,o),col,n,m)
    def top(u0,u1,y,o0,o1,col,n=1): quad(P(u0,y,o1),P(u1,y,o1),P(u1,y,o0),P(u0,y,o0),col,n)
    def under(u0,u1,y,o0,o1,col,n=1): quad(P(u0,y,o0),P(u1,y,o0),P(u1,y,o1),P(u0,y,o1),col,n)
    D=.62; foot=.5; rh=(h-foot-.35)/rows; f(0,w,foot,h-.3,0,BACK,4,rows)
    f(0,w,0,foot,D+.06,CASE,5); top(0,w,foot,D-.02,D+.06,CASE,5); f(0,w,foot-.09,foot-.03,D+.09,GOLD,4)
    f(0,w,h-.35,h,D+.06,CASE,5); f(0,w,h-.32,h-.25,D+.1,GOLD,4); top(0,w,h,0,D+.06,CASE,5); under(0,w,h-.35,0,D+.06,CASE,5)
    for x0,x1 in ((0,.16),(w/2-.07,w/2+.07),(w-.16,w)):
        f(x0,x1,foot,h-.35,D,CASE,1,rows)
        for u,sg in ((x0,-1),(x1,1)):
            if 0<u<w: quad(*([P(u,foot,D),P(u,foot,0),P(u,h-.35,0),P(u,h-.35,D)] if sg>0 else [P(u,foot,0),P(u,foot,D),P(u,h-.35,D),P(u,h-.35,0)]),CASE,1,rows)
    for r in range(rows):
        y=foot+r*rh
        if r: f(0,w,y-.09,y,D-.02,CASE,5); top(0,w,y,0,D-.02,CASE,4); under(0,w,y-.09,0,D-.02,CASE,4)
        for a,b in ((.18,w/2-.09),(w/2+.09,w-.18)):
            u=a+.02; run=R.choice(BOOKS); left=R.randint(2,6)
            while u<b-.1:
                t=R.uniform(.12,.24)/dens
                if u+t>b: break
                if left<=0: run=R.choice(BOOKS); left=R.randint(1,6)
                left-=1
                if R.random()<.035: u+=R.uniform(.15,.4); continue
                hh=(rh-.09)*R.uniform(.68,.93); d=D-.08-R.uniform(0,.14); k=R.uniform(.86,1.1); col=tuple(min(1,c*k) for c in run)
                f(u,u+t-.012,y,y+hh,d,col,1,1); quad(P(u,y+hh,d),P(u+t-.012,y+hh,d),P(u+t-.012,y+hh,d-.35),P(u,y+hh,d-.35),PAGE)
                SMALL[0]=1; quad(P(u+t-.012,y,d),P(u+t-.012,y,d-.35),P(u+t-.012,y+hh,d-.35),P(u+t-.012,y+hh,d),col); quad(P(u,y,d-.35),P(u,y,d),P(u,y+hh,d),P(u,y+hh,d-.35),col)
                if R.random()<.75:
                    OVER[0]=1
                    for q in ((.12,.17),(.8,.85)): f(u+.004,u+t-.016,y+hh*q[0],y+hh*q[1],d+.006,GOLD if sum(col)>.02 and run not in BOOKS[4:6] else NAVY)
                SMALL[0]=0; OVER[0]=0; u+=t
def arch(P,w,y,r,depth,face,col,edge=GOLD,n=18,top=None):
    """the wall over a round arch: P(u, y, out), w wide, the arch springs at y with radius r in the middle, up to top"""
    c=w/2; pts=[(c-r*math.cos(i/n*PI),y+r*math.sin(i/n*PI)) for i in range(n+1)]
    for i in range(n):
        (a,b),(d,e)=pts[i],pts[i+1]; quad(P(a,b,face),P(d,e,face),P(d,top,face),P(a,top,face),col,1,3)
        quad(P(d,e,face),P(a,b,face),P(a,b,face-depth),P(d,e,face-depth),col,1,2)
        k=(r+.13)/r; quad(P(a,b,face+.05),P(d,e,face+.05),P(c+(d-c)*k,y+(e-y)*k,face+.05),P(c+(a-c)*k,y+(b-y)*k,face+.05),edge)
    if c-r>.01: quad(P(0,y,face),P(c-r,y,face),P(c-r,top,face),P(0,top,face),col,1,4); quad(P(c+r,y,face),P(w,y,face),P(w,top,face),P(c+r,top,face),col,1,4)
def pane(P,w,y0,y1,r,out,bars=(1,3)):
    """leading of a window: gold bars, no glass: the light comes through"""
    c=w/2
    for i in range(1,bars[0]+1):
        u=c-r+2*r*i/(bars[0]+1); t=y1+math.sqrt(max(0,r*r-(u-c)**2)); rod(P(u,y0,out),P(u,t,out),.05,GOLD,6)
    for j in range(1,bars[1]+1): y=y0+(y1-y0)*j/bars[1]; rod(P(c-r,y,out),P(c+r,y,out),.05,GOLD,6)
def sky(P,w,y0,y1,out,fn,n=10,m=14,glow=1.): quad(P(0,y0,out),P(w,y0,out),P(w,y1,out),P(0,y1,out),None,n,m,glow,fn)
def cloud(x,y):
    s=0
    for i,(a,b,c) in enumerate(((.31,.17,1.),(.62,.41,.6),(1.3,.9,.3),(2.7,2.1,.16))): s+=math.sin(x*a+i*1.7)*math.cos(y*b+i*2.3+x*.13)*c
    return s
def heaven(p):
    y=max(0,min(1,(p.y+2)/22)); base=[rgb('#FFE3A0'),rgb('#FFF0C8'),rgb('#CFE6F8'),rgb('#86BFEE'),rgb('#5FA6E4')]; t=y*4; i=min(3,int(t)); k=t-i; c=[base[i][q]*(1-k)+base[i+1][q]*k for q in range(3)]
    s=max(0,min(1,(cloud(p.x*1.1,p.y*1.4)-.15)*1.1))*(1-.45*y); sun=math.exp(-((p.x-1.5)**2+(p.y-6)**2)/26); return tuple(min(1.,(c[q]*(1-s)+rgb('#FFFDF6')[q]*s)*1.0+sun*(.6,.45,.2)[q]) for q in range(3))
def sides():
    for s in (-1,1):
        for b in range(NB):
            u0=Z0+b*BAY; P=(lambda u,y,o,s=s,u0=u0: T(s,u0+(u if s>0 else BAY-u),y,o))
            Q=lambda u,y,o: P(u+.6,y,o-.9)                       # a niche between two pillars
            shelf(Q,BAY-1.2,H0,8); arch(lambda u,y,o:P(u+.6,y,o),BAY-1.2,H0+.02,2.4,.9,0,STONE,top=10.6)
            sky(lambda u,y,o:P(u+.6,y,o-3.2),BAY-1.2,H0-.2,10.2,0,lambda p:rgb('#DFF1FF'),3,3); pane(lambda u,y,o:P(u+.6,y,o),BAY-1.2,H0,H0+.1,2.4,-.5,(3,1))
            quad(P(.6,H0,-3.2),P(BAY-.6,H0,-3.2),P(BAY-.6,H0,-.2),P(.6,H0,-.2),STONE2)
            # its pillar
            x,_,z=T(s,u0,0,.16); lathe(x,z,[(.86,0,0),(.86,.35,STONE2),(.7,.42,GOLD),(.7,.55,GOLD),(.56,.75,STONE),(.52,3,STONE),(.5,6.2,STONE),(.5,6.6,STONE),(.6,6.7,GOLD),(.6,6.85,GOLD),(.54,6.95,STONE),(.86,7.7,STONE2),(.92,7.75,GOLD),(.92,7.95,GOLD),(.6,8.0,STONE)],20)
            wall(s,u0-.6,u0+.6,0,10.6,0,STONE,.6); wall(s,u0-.42,u0+.42,8,SPR,.32,STONE,.6)
            for e in (-.42,.42):
                q=[T(s,u0+e,8,0),T(s,u0+e,8,.32),T(s,u0+e,SPR,.32),T(s,u0+e,SPR,0)]; quad(*(q if (e>0)==(s<0) else [q[1],q[0],q[3],q[2]]),STONE,1,5)
            # the band of gold and silver over the arches
            for y0,y1,o,c in ((10.6,10.75,.12,GOLD),(10.75,11.6,.05,STONE2),(11.6,11.8,.16,GOLD),(11.8,SPR,.36,STONE)): wall(s,u0,u0+BAY,y0,y1,o,c,1.2)
            quad(P(0,SPR,.36),P(BAY,SPR,.36),P(BAY,SPR,-.6),P(0,SPR,-.6),STONE,5); 
            for k in range(6): 
                a=T(s,u0+.5+k,11.17,.09); SMALL[0]=1; ring(a,.2,.035,((0,0,1),(0,1,0)),GOLD,10,4); SMALL[0]=0
def vault():
    n=26; z1=Z0+NB*BAY
    for b in range(NB):
        u0=Z0+b*BAY
        for i in range(n):
            a0,a1=PI*i/n,PI*(i+1)/n; hole=i in (4,5,6,7) or i in (n-8,n-7,n-6,n-5)
            p=lambda a,z,r=W-.1:(math.cos(a)*r,SPR+math.sin(a)*r*.92,z)
            if hole:                                             # windows in the vault: here the sun comes in
                for z_0,z_1 in ((u0+.44,u0+1.6),(u0+BAY-1.6,u0+BAY-.44)): quad(p(a0,z_0),p(a0,z_1),p(a1,z_1),p(a1,z_0),STONE,2)
                continue
            quad(p(a0,u0+.44),p(a0,u0+BAY-.44),p(a1,u0+BAY-.44),p(a1,u0+.44),STONE,4)
        for i in range(n):                                       # its rib, with a gold edge on both sides
            a0,a1=PI*i/n,PI*(i+1)/n; p=lambda a,z,r:(math.cos(a)*r,SPR+math.sin(a)*r*.92,z)
            quad(p(a0,u0-.42,W-.5),p(a0,u0+.42,W-.5),p(a1,u0+.42,W-.5),p(a1,u0-.42,W-.5),STONE2)
            for z,g in ((u0-.42,0),(u0+.42,1)):
                q=[p(a0,z,W-.5),p(a1,z,W-.5),p(a1,z,W-.1),p(a0,z,W-.1)]; quad(*(q if g else q[::-1]),STONE2)
                quad(p(a0,z-.05,W-.53),p(a0,z+.05,W-.53),p(a1,z+.05,W-.53),p(a1,z-.05,W-.53),GOLD)
    # rims and leading of the windows
        for lo,hi in ((4,8),(n-8,n-4)):
            A0,A1=PI*lo/n,PI*hi/n; pt=lambda a,z:(math.cos(a)*(W-.12),SPR+math.sin(a)*(W-.12)*.92,z)
            for z in (u0+1.6,u0+3,u0+BAY-1.6):
                for k in range(8): rod(pt(A0+(A1-A0)*k/8,z),pt(A0+(A1-A0)*(k+1)/8,z),.06,GOLD,5)
            for a in (A0,(A0+A1)/2,A1): rod(pt(a,u0+1.6),pt(a,u0+BAY-1.6),.06,GOLD,5)
FINE=True
def back():
    P=lambda u,y,o:(u-W,y,Z0+o); r=4.6; c=W
    Q=lambda x0:(lambda u,y,o:(x0+u,y,Z0+.2+o))
    arch(lambda u,y,o:(u-W+0.,y,Z0+o),2*W,15.2,r,1.1,.6,STONE,n=28,top=26)
    for s in (-1,1):
        a,b=(-W,-r) if s<0 else (r,W); quad((a,0,Z0+.6),(b,0,Z0+.6),(b,15.2,Z0+.6),(a,15.2,Z0+.6),STONE,10,16)
        x=s*r; q=[(x,0,Z0+.6),(x,0,Z0-.5),(x,15.2,Z0-.5),(x,15.2,Z0+.6)]; quad(*(q if s<0 else [q[1],q[0],q[3],q[2]]),STONE,2,14)
        quad((x-(.13 if s<0 else 0),0,Z0+.66),(x+(.13 if s>0 else 0),0,Z0+.66),(x+(.13 if s>0 else 0),15.2,Z0+.66),(x-(.13 if s<0 else 0),15.2,Z0+.66),GOLD,1,8)
        for lvl,(y,h,rows) in enumerate(((0,H0,8),(H0+1.0,6.2,7))):
            x0=-W+.9 if s<0 else r+1.0; shelf(lambda u,yy,o,x0=x0,y=y:(x0+u,y+yy,Z0+.62+o),W-r-1.9,h,rows)
        # a walk along the upper shelves with a rail of gold
        x0,x1=(-W,-r-.1) if s<0 else (r+.1,W); box(x0,x1,H0+.35,H0+.75,Z0+.6,Z0+2.4,STONE2,'flrtu',.9); box(x0,x1,H0+.72,H0+.82,Z0+2.3,Z0+2.5,GOLD,'ftu')
        rod((x0,H0+1.85,Z0+2.35),(x1,H0+1.85,Z0+2.35),.07,GOLD)
        n=12
        for i in range(n+1): x=x0+(x1-x0)*i/n; rod((x,H0+.8,Z0+2.35),(x,H0+1.85,Z0+2.35),.04,GOLD,5); ring((x+(x1-x0)/n/2,H0+1.3,Z0+2.35),.2,.03,((1,0,0),(0,1,0)),GOLD,10,4) if i<n else 0
        # a ladder
        lx=s*7.6
        for d in (-.32,.32): rod((lx+d,0,Z0+3.1),(lx+d,H0-.1,Z0+1.5),.06,GOLD,6)
        for k in range(1,12): t=k/12; rod((lx-.32,H0*t,Z0+3.1-1.6*t),(lx+.32,H0*t,Z0+3.1-1.6*t),.045,GOLD,5)
    # the great window: what stands behind it is the morning
    quad((-24,-3,Z0-9),(24,-3,Z0-9),(24,27,Z0-9),(-24,27,Z0-9),None,*((150,94) if FINE else (44,28)),1.,heaven)
    for i in range(1,4):
        x=-r+2*r*i/4; rod((x,0,Z0),(x,15.2+math.sqrt(r*r-x*x),Z0),.1 if i==2 else .07,GOLD,8)
    for y in (3.05,6.1,9.1,12.15,15.2): rod((-r,y,Z0),(r,y,Z0),.1 if y>15 else .06,GOLD,8)
    ring((0,15.2,Z0),r*.52,.07,((1,0,0),(0,1,0)),GOLD,30,6,0,0,PI); box(-r,r,0,.5,Z0-.4,Z0+.7,STONE2,'ft',.9)
def floor():
    def col(p):
        k=(math.floor(p.x/1.5+100)+math.floor(p.z/1.5+100))%2; return rgb('#F4F6FA') if k else rgb('#CFDDEE')
    z1=Z0+NB*BAY; quad((-W-.9,0,z1),(W+.9,0,z1),(W+.9,0,Z0-1),(-W-.9,0,Z0-1),None,56,96,0.,col)
    OVER[0]=1
    for s in (-1,1): quad((s*11.9-.09,.012,z1),(s*11.9+.09,.012,z1),(s*11.9+.09,.012,Z0+1),(s*11.9-.09,.012,Z0+1),GOLD,1,60)
    for r0,r1,c in ((9.1,9.25,GOLD),(9.4,9.45,GOLD)):               # a ring of gold in the floor, in front of the book
        for i in range(60):
            a,b=PI*i/60,PI*(i+1)/60; q=lambda a,r:(math.cos(a)*r*1.24,.014,7.2+math.sin(a)*r*.75); quad(q(a,r1),q(a,r0),q(b,r0),q(b,r1),c)
    OVER[0]=0
def page(x):                                                     # how high a page lies: it falls into the fold
    return -.42*math.exp(-(abs(x)/.62)**1.6)
def book():
    """the great open book under everything: its pages are the stage. y=0 is where feet stand"""
    y=DY; X=11.2; Zf,Zb=6.6,-5.4; T_=.5
    n=44
    for s in (-1,1):
        for i in range(n//2):
            a,b=X*i/(n/2),X*(i+1)/(n/2); a,b=(a,b) if s>0 else (-b,-a)
            quad((a,y+page(a),Zf),(b,y+page(b),Zf),(b,y+page(b),Zb),(a,y+page(a),Zb),PAGE,1,30)
            quad((a,y-T_-.02,Zf),(b,y-T_-.02,Zf),(b,y+page(b),Zf),(a,y+page(a),Zf),None,1,6,0.,lambda p:rgb('#F3E4BE') if int(p.y*24)%2 else rgb('#DCC48E'))
        q=[(s*X,y-T_,Zf),(s*X,y-T_,Zb),(s*X,y,Zb),(s*X,y,Zf)]; quad(*(q if s>0 else [q[1],q[0],q[3],q[2]]),rgb('#E9D6A6'),12,5)
        # what is written: two columns a page
        for c in (0,1):
            for l in range(27):
                z=Zb+.9+l*.4; x0=(1.55+c*4.7) if s>0 else (-10.35+c*4.7); w=4.1 if (l+c*3)%7 else R.uniform(1.4,3.2)
                if s>0 and c==1 and l in (11,12,13): continue
                OVER[0]=1; a,b=x0,x0+w; quad((a,y+page(a)+.012,z+.13),(b,y+page(b)+.012,z+.13),(b,y+page(b)+.012,z),(a,y+page(a)+.012,z),INKL,8); OVER[0]=0
    OVER[0]=1
    for l in range(3): z=Zb+.9+(11+l)*.4; quad((6.25,y+.012,z+.3),(10.35,y+.012,z+.3),(10.35,y+.012,z-.08),(6.25,y+.012,z-.08),rgb('#FFD45A'),6)
    OVER[0]=0
    box(-X-.45,X+.45,y-T_-.22,y-T_,Zb-.4,Zf+.4,NAVY,'fblrt',.8); box(-X-.5,X+.5,y-T_-.26,y-T_-.2,Zf+.38,Zf+.46,GOLD,'ftu')
    for x,c in ((-3.6,'#3F8FD6'),(-2.6,'#35A877'),(3.1,'#D8464C')):
        c=rgb(c); quad((x,0.02,Zf+1.9),(x+.7,.02,Zf+1.9),(x+.7,.02,Zf+.5),(x,.02,Zf+.5),c,1,3); quad((x,.02,Zf+.5),(x+.7,.02,Zf+.5),(x+.7,y-.35,Zf+.02),(x,y-.35,Zf+.02),c,1,2)
DY=0.; 
def lamps():
    for z in (-10,2,14,26):
        for x in (-6.4,6.4):
            y=11.6; rod((x,y,z),(x,SPR+math.sqrt(max(0,(W-.2)**2-x*x))*.92,z),.035,GOLD,5); ring((x,y,z),1.25,.07,((1,0,0),(0,0,1)),GOLD,24,5); ring((x,y+.55,z),.7,.05,((1,0,0),(0,0,1)),GOLD,16,4)
            for i in range(3): a=i/3*2*PI; rod((x,y+1.5,z),(x+math.cos(a)*1.25,y,z+math.sin(a)*1.25),.025,GOLD,4)
            for i in range(8): a=i/8*2*PI; p=(x+math.cos(a)*1.25,y+.07,z+math.sin(a)*1.25); rod(p,(p[0],p[1]+.32,p[2]),.06,PAGE,6); ball((p[0],p[1]+.45,p[2]),.085,rgb('#FFE28A'),6,3.,1.6)
def stands():
    """piles of books and a globe at the foot of the shelves"""
    for s in (-1,1):
        for z in (-13.5,9.5,21.5):
            x=s*(W-2.2); y=0
            for k in range(R.randint(3,6)): h=R.uniform(.2,.34); a=R.uniform(-.12,.12); c=R.choice(BOOKS); w,d=R.uniform(.62,.8),R.uniform(.48,.6); box(x-w+a,x+w+a,y,y+.05,z-d,z+d,c,'flrb'); box(x-w+a+.05,x+w+a-.05,y+.05,y+h-.05,z-d+.05,z+d-.05,PAGE,'flrb'); box(x-w+a,x+w+a,y+h-.05,y+h,z-d,z+d,c,'flrbt'); y+=h
    x,z=-9.6,-10.5; lathe(x,z,[(.7,0,0),(.7,.12,GOLD),(.12,.2,GOLD),(.1,1.2,GOLD),(.3,1.3,GOLD)],16); ball((x,2.35,z),1.0,rgb('#6FB4E6'),22); ring((x,2.35,z),1.12,.05,((math.sin(.4),math.cos(.4),0),(0,0,1)),GOLD,36,6)
def make(podium=True):
    global DY
    DY=0. if podium else 0.
    floor_y=-.72
    floor(); base=len(V); 
    for i in range(base): V[i]=(V[i][0],V[i][1]+floor_y,V[i][2])
    k=len(V); sides(); vault(); back(); lamps(); stands()
    for i in range(k,len(V)): V[i]=(V[i][0],V[i][1]+floor_y,V[i][2])
    book()
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; obs=[]
    mt=bpy.data.materials.new('all'); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.55; b.inputs['Specular IOR Level'].default_value=.25
    A=nt.nodes.new('ShaderNodeAttribute'); A.attribute_name='base'; Q=nt.nodes.new('ShaderNodeAttribute'); Q.attribute_name='own'; nt.links.new(A.outputs['Color'],b.inputs['Base Color']); nt.links.new(A.outputs['Color'],b.inputs['Emission Color'])
    mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=.95; nt.links.new(Q.outputs['Fac'],mu.inputs[0]); nt.links.new(mu.outputs[0],b.inputs['Emission Strength'])
    for over in (0,1):                                           # what only lies on something (lines of writing, gold bands) throws no shade on it
        mine=[f for f in range(len(F)) if O[f]==over]; m=bpy.data.meshes.new('hall%d'%over); m.from_pydata([(x,-z,y) for x,y,z in V],[],[F[f] for f in mine]); m.update()
        col=m.color_attributes.new('base','FLOAT_COLOR','CORNER'); gl=m.attributes.new('own','FLOAT','CORNER'); n=len(m.loops); a=np.ones((n,4),np.float32); g=np.zeros(n,np.float32)
        for p,f in zip(m.polygons,mine): a[p.loop_start:p.loop_start+p.loop_total,:3]=C[f]; g[p.loop_start:p.loop_start+p.loop_total]=G[f]
        col.data.foreach_set('color',a.ravel()); gl.data.foreach_set('value',g); m.polygons.foreach_set('use_smooth',np.array([S[f] for f in mine],bool)); m.materials.append(mt)
        ob=bpy.data.objects.new('hall%d'%over,m); ob['faces']=mine; sc.collection.objects.link(ob); obs.append(ob)
        if over: ob.visible_shadow=ob.visible_diffuse=ob.visible_glossy=False
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*rgb('#BFDFFF'),1); w.node_tree.nodes['Background'].inputs[1].default_value=.58
    def sun(d,k,c,a=.02): l=bpy.data.lights.new('sun','SUN'); l.energy=k; l.color=rgb(c); l.angle=a; o=bpy.data.objects.new('sun',l); o.rotation_euler=Vector((d[0],-d[2],d[1])).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
    sun((-.62,-1,.42),4.0,'#FFDFA0')                             # the morning sun, through the windows of the vault on the right
    def area(p,q,s,k,c): l=bpy.data.lights.new('a','AREA'); l.energy=k; l.size=s; l.color=rgb(c); o=bpy.data.objects.new('a',l); p,q=Vector((p[0],-p[2],p[1])),Vector((q[0],-q[2],q[1])); o.location=p; o.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; sc.collection.objects.link(o)
    area((0,12,Z0-3),(0,2,6),9,3000,'#FFE7B0'); area((0,14,30),(0,3,-6),14,1500,'#E6F0FF')
    sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_denoising=True; sc.view_settings.view_transform='AgX' if False else 'Standard'; return sc,obs
CAMS={'page':((0,3.4,17.5),(0,5.2,-10),62),'tall':((0,3.2,21),(0,6.6,-10),70),'open':((-10,8,27),(0,3,0),46),'party':((7,6,24),(0,6,-8),50),'sky':((0,1.5,14),(0,13,-10),60)}
def look(out,cam='page',w=960,h=540,sa=32,vol=False):
    make(); sc,_=scene(); p,q,f=CAMS[cam]; c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.angle=math.radians(f); o=bpy.data.objects.new('c',c); P,Q=Vector((p[0],-p[2],p[1])),Vector((q[0],-q[2],q[1])); o.location=P; o.rotation_euler=(Q-P).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); sc.camera=o
    sc.render.resolution_x,sc.render.resolution_y=w,h; sc.cycles.samples=sa; sc.render.filepath=out; bpy.ops.render.render(write_still=True); print('faces',len(F),'points',len(V))
def bake(out,sa=64):
    """light and shade as one colour a corner; corners that are alike are one point. What a phone leaves out stands at the end"""
    global FINE
    FINE=False; make(); sc,obs=scene(); start=np.cumsum([0]+[len(f) for f in F]); c=np.zeros((start[-1],3),np.float32); sc.cycles.samples=sa; sc.render.bake.target='VERTEX_COLORS'; sc.render.bake.view_from='ABOVE_SURFACE'; sc.cycles.bake_type='COMBINED'
    for ob in obs:
        m=ob.data; r=m.color_attributes.new('lit','FLOAT_COLOR','CORNER'); m.color_attributes.active_color=m.color_attributes['lit']; bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=ob; ob.select_set(True); bpy.ops.object.bake(type='COMBINED',target='VERTEX_COLORS',use_clear=True)
        n=len(m.loops); e=np.zeros(n*4,np.float32); m.color_attributes['lit'].data.foreach_get('color',e); e=np.clip(e.reshape(n,4)[:,:3],0,1); at=0
        for f in ob['faces']: k=len(F[f]); c[start[f]:start[f]+k]=e[at:at+k]; at+=k
    np.save(out+'/lit.npy',c); pack(out,c)
def pack(out,c):
    c=np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-6),1/2.4)-.055); at={}; pts=[]; cols=[]; tri=[[],[]]; loop=0; UNIT=600
    # neighbours in the same plane share their light, or the quads would show as tiles
    key=[tuple(round(q*UNIT) for q in v) for v in V]; acc={}
    for f in range(len(F)):
        L=F[f]; a,b,d=(Vector(V[L[0]]),Vector(V[L[1]]),Vector(V[L[-2]])); q=(b-a).cross(d-a); q=q.normalized() if q.length>0 else q; nk=(0,0,0) if S[f] else tuple(round(t*8) for t in q)
        for k,i in enumerate(L): acc.setdefault((key[i],nk,'sky' if G[f] and isinstance(C[f][0],tuple) else C[f],O[f]),[]).append(loop+k)
        loop+=len(L)
    e=np.zeros_like(c)
    for v in acc.values(): e[v]=c[v].mean(0)
    loop=0
    for f in range(len(F)):
        ix=[]
        for k,i in enumerate(F[f]):
            q=(key[i],tuple(int(round(t*63))*4 for t in e[loop+k]))
            if q not in at: at[q]=len(pts); pts.append(q[0]); cols.append(q[1])
            ix.append(at[q])
        loop+=len(F[f]); tri[X[f]]+=[(ix[0],ix[j],ix[j+1]) for j in range(1,len(ix)-1) if len({ix[0],ix[j],ix[j+1]})==3]
    # points in the order they are used
    T=tri[0]+tri[1]; new={}; I=[]
    for t in T:
        for i in t:
            if i not in new: new[i]=len(new)
            I.append(new[i])
    od=sorted(new,key=new.get); P=np.array([pts[i] for i in od],np.int32); K=np.array([cols[i] for i in od],np.uint8); lite=len({i for t in tri[0] for i in t}); top=0; H=[]
    for i in I: H.append(top-i); top+=i==top
    head=json.dumps({'unit':UNIT,'points':len(od),'tris':len(T),'lite':len(tri[0]),'litePoints':lite}).encode(); head+=b' '*(-len(head)%4)
    def two(a): a=np.asarray(a,np.int64)&65535; return (a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes()
    d=b'W3'+struct.pack('<H',len(head))+head+b''.join(two(np.diff(P[:,k],prepend=0)) for k in range(3))+b''.join(np.diff(K[:,k].astype(np.int16),prepend=0).astype(np.uint8).tobytes() for k in range(3))+two(H)+(np.asarray(H,np.int64)>>16).astype(np.uint8).tobytes()
    open(out+'/library.w3','wb').write(d); z=gzip.compress(d,9,mtime=0); open(out+'/library.w3.gz','wb').write(z); print(json.loads(head),'bytes',len(d),'squeezed',len(z))
if __name__=='__main__':
    a=sys.argv[1:]
    if a[0]=='look': look(os.path.abspath(a[1]),a[2] if len(a)>2 else 'page',*(int(x) for x in a[3:6]))
    if a[0]=='bake': bake(os.path.abspath(a[1]),int(a[2]) if len(a)>2 else 64)
    if a[0]=='pack': FINE=False; make(); pack(os.path.abspath(a[1]),np.load(a[1]+'/lit.npy'))
