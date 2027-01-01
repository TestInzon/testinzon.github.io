"""rooms.py : the inside of the village's houses that one can walk into (the owner, 30 Dec 2026: "Start on all of it"): queenslander, beach, homestead; and their front doors, which swing.
A room's walls are seen from inside only, so whoever looks in from outside looks through the near wall and the roof (village-rooms.js lets the house itself give way there). Windows are holes: the village is outside.
ROOM says in numbers what village-rooms.js needs, in the house's own metres (homes.py): box the walls [x0, x1, z0, z1], y the floor, top the ceiling, door [middle x, z, width, height], solid what stands in it
[x0, x1, z0, z1, height], seats [x, z, height, turned], and by name what one does there. LOD 0 and 1 as everywhere"""
import chunky as K
from homes import *; from homes import _lathe
CREAM='#fbeed2'; DARK='#6b4a35'; IRON='#33363d'; METAL_=PLAIN
from homeplan import ROOM
def inner(b): x0,x1,z0,z1=b; return [(M((0,0,z1),(0,PI,0)),-x1,-x0),(M((x1,0,0),(0,-HP,0)),z0,z1),(M((0,0,z0)),x0,x1),(M((x0,0,0),(0,HP,0)),-z1,-z0)] # front, right, back, left: each wall's own x along it, y up, z into the room; from where to where
def boards(k,m,a,b,y0,y1,holes,col,h=.24,seed=1,low=None,up=0): # a wall of lying boards with holes in it: [x0, x1, y0, y1]. low: (how high, its colour), the lower part
    Y=sorted({y0,y1,*[y for q in holes for y in q[2:4] if y0<y<y1],*([low[0]] if low else []),*[y0+h*i for i in range(1,int((y1-y0)/h)+1) if y0+h*i<y1-.04]}); g=.006 if K.LOD==0 else 0
    for i,(c,d) in enumerate(zip(Y,Y[1:])):
        if d-c<.004: continue
        X=[a,b]; cut=sorted((max(a,q[0]),min(b,q[1])) for q in holes if q[2]<=c+1e-4 and q[3]>=d-1e-4 and q[0]<b and q[1]>a); x=a; S=[] # a hole beside this stretch of the wall is none of its business: counted in, it sent the boards back over the doors
        for u,v in cut: S.append((x,u)); x=v
        S.append((x,b)); cl=low[1] if low and d<=low[0]+1e-4 else col
        for u,v in S:
            if v-u>.01: k.add(hard([([(u,c+g,0),(v,c+g,0),(v,d,0),(u,d,0)],0)]+([([(u,d-.018,.004),(v,d-.018,.004),(v,d,.012),(u,d,.012)],1)] if K.LOD==0 and d-c>.12 else [])),WOOD,shade_(cl,1+(.045 if (i+seed)%2 else -.045)),m,var=.03)
def rail_(k,m,a,b,y,h,d,col,holes=()): # a rail or a skirting along a wall, its front and its upper side only; it stops where a hole is
    x=a; S=[]
    for q in sorted(holes):
        if q[2]<y+h and q[3]>y: S.append((x,q[0]-.10)); x=q[1]+.10
    S.append((x,b)); [k.add(hard([([(u,y,d),(v,y,d),(v,y+h,d),(u,y+h,d)],0),([(u,y+h,d),(v,y+h,d),(v,y+h,0),(u,y+h,0)],1)]),WOOD,col,m,var=0) for u,v in S if v-u>.04]
def opening(k,m,q,col,nx=2,ny=2,sill=1,cloth=None,seed=1): # the frame round a hole, its cheeks, bars that stand in the air, a curtain to each side
    x0,x1,y0,y1=q; t=.09; L=[[(x0-t,y0-(t if sill else 0),.03),(x0,y0-(t if sill else 0),.03),(x0,y1+t,.03),(x0-t,y1+t,.03)],[(x1,y0-(t if sill else 0),.03),(x1+t,y0-(t if sill else 0),.03),(x1+t,y1+t,.03),(x1,y1+t,.03)],[(x0,y1,.03),(x1,y1,.03),(x1,y1+t,.03),(x0,y1+t,.03)]]+([[(x0,y0-t,.03),(x1,y0-t,.03),(x1,y0,.03),(x0,y0,.03)]] if sill else [])
    L+=[[(x0,y0,.03),(x0,y0,-.10),(x0,y1,-.10),(x0,y1,.03)],[(x1,y0,-.10),(x1,y0,.03),(x1,y1,.03),(x1,y1,-.10)],[(x0,y1,.03),(x0,y1,-.10),(x1,y1,-.10),(x1,y1,.03)]]; k.add(hard([(p,.4) for p in L]),WOOD,col,m,var=0)
    if sill: k.add(hard([([(x0-t-.03,y0+.005,.13),(x1+t+.03,y0+.005,.13),(x1+t+.03,y0+.005,-.10),(x0-t-.03,y0+.005,-.10)],1),([(x0-t-.03,y0-.05,.13),(x1+t+.03,y0-.05,.13),(x1+t+.03,y0+.005,.13),(x0-t-.03,y0+.005,.13)],.4)]),WOOD,col,m,var=0)
    b=.035
    for i in range(1,nx): x=x0+(x1-x0)*i/nx; k.add(hard([([(x-b/2,y0,-.03),(x+b/2,y0,-.03),(x+b/2,y1,-.03),(x-b/2,y1,-.03)],.3)]),WOOD,col,m,var=0)
    for i in range(1,ny): y=y0+(y1-y0)*i/ny; k.add(hard([([(x0,y-b/2,-.028),(x1,y-b/2,-.028),(x1,y+b/2,-.028),(x0,y+b/2,-.028)],.3)]),WOOD,col,m,var=0)
    if cloth:
        w=.17+.05*R(seed); bot=y0-.12 if sill else y0+.10
        for s in (1,-1): e=x1+t+.02 if s>0 else x0-t-.02; k.add(sheet((8,4)[min(1,K.LOD)],(4,2)[min(1,K.LOD)],lambda u,v,e=e,s=s:(e-s*w*(1.25-.42*math.sin(v*PI*.92+.2))*(1-u if s>0 else u),bot+(y1+t+.02-bot)*v,.075+.022*math.sin(u*TAU*2.2+seed))),PLASTER,cloth,m,var=0)
        k.add(tube([(x0-t-.10,y1+t+.05,.09),(x1+t+.10,y1+t+.05,.09)],.018,5),WOOD,DARK,m,var=0)
def floor_(k,b,y,col,n=None): # boards along z, their upper faces only
    x0,x1,z0,z1=b; n=n or (int((x1-x0)/.22) if K.LOD==0 else int((x1-x0)/.5)); g=.006 if K.LOD==0 else 0
    if K.LOD==0: k.add(hard([([(x0,y-.012,z1),(x1,y-.012,z1),(x1,y-.012,z0),(x0,y-.012,z0)],0)]),PLAIN,'#5d4838',var=0)
    for i in range(n):
        a,c=x0+(x1-x0)*i/n+g,x0+(x1-x0)*(i+1)/n-g; q=z0+(z1-z0)*(.25+.5*R(i*3.3)); S=((z0,q-.004),(q+.004,z1)) if K.LOD==0 else ((z0,z1),)
        for u,v in S: k.add(hard([([(a,y,v),(c,y,v),(c,y,u),(a,y,u)],0)]),WOOD,col,var=.11)
def ceiling(k,b,y,col,beam): # seen from below only: whoever looks down into the room looks through it
    x0,x1,z0,z1=b; q=Kit(); n=8 if K.LOD==0 else 3
    for i in range(n): a,c=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; q.add(hard([([(a,y,z0),(c,y,z0),(c,y,z1),(a,y,z1)],0)]),WOOD,shade_(col,1+.05*(-1)**i),var=0)
    for x in np.arange(x0+.7,x1-.3,1.1): q.add(hard([([(x-.05,y-.10,z0),(x+.05,y-.10,z0),(x+.05,y-.10,z1),(x-.05,y-.10,z1)],.3),([(x-.05,y,z0),(x-.05,y-.10,z0),(x-.05,y-.10,z1),(x-.05,y,z1)],0),([(x+.05,y-.10,z0),(x+.05,y,z0),(x+.05,y,z1),(x+.05,y-.10,z1)],0)]),WOOD,beam,var=0)
    return q
def B(k,w,h,d,x,y,z,col,mat=None,ry=0,c=.02,var=.05): k.add(box(w,h,d,c),WOOD if mat is None else mat,col,M((x,y+h/2,z),(0,ry,0)),var=var) # a box that stands on y
def cushion(k,w,h,d,x,y,z,col,ry=0,rx=0): V,F,*E=box(w,h,d,min(.07,h*.45)); k.add((V,F,*E),PLASTER,col,M((x,y+h/2,z),(rx,ry,0)),var=.03)
def rug(k,x,z,y,rx,rz,cols): # rings of a plaited rug
    n=(28,14)[min(1,K.LOD)]
    for i,c in enumerate(cols): f=1-i/len(cols); g=y+.008+.0035*i; k.add((np.array([(x+math.cos(a)*rx*f,g,z+math.sin(a)*rz*f) for a in np.arange(n)/n*TAU]+[(x,g,z)]),np.array([(n,(j+1)%n,j) for j in range(n)]),np.zeros(n)),PLASTER,c,var=0)
def picture(k,m,w,h,fr,bg,draw=None): # a small picture on the wall
    k.add(box(w+.10,h+.10,.05,.014,False),WOOD,fr,m@M((0,0,.03)),var=0); k.add(hard([([(-w/2,-h/2,.058),(w/2,-h/2,.058),(w/2,h/2,.058),(-w/2,h/2,.058)],0)]),PLASTER,bg,m,var=0); draw and draw(k,m@M((0,0,.060)))
def hills(k,m): # a painted land: a sun, two hills
    k.add(hard([([(math.cos(a)*.05+.06,math.sin(a)*.05+.04,.001) for a in np.arange(9)/9*TAU],0)]),PLASTER,'#ffd35c',m,var=0); k.add(hard([([(-.17,-.13,.002),(.17,-.13,.002),(.17,-.02,.002),(.05,.02,.002),(-.06,-.04,.002),(-.17,.01,.002)],0)]),PLASTER,'#7fae5a',m,var=0); k.add(hard([([(-.17,-.13,.004),(.17,-.13,.004),(.17,-.09,.004),(0,-.05,.004),(-.17,-.08,.004)],0)]),PLASTER,'#4f8a4a',m,var=0)
def cup(k,x,y,z,col): k.add(lathe([(.030,0),(.042,.01),(.046,.085),(.038,.085),(.034,.02),(0,.02)],(10,6)[min(1,K.LOD)]),PLASTER,col,M((x,y,z)),var=0)
def book(k,x,y,z,ry,open_=1): # open on the table, large enough to be seen
    m=M((x,y,z),(0,ry,0))
    if open_:
        for s in (1,-1): k.add(box(.21,.022,.29,.006),PLASTER,'#fff8e6',m@M((s*.107,.030,0),(0,0,s*.10)),var=0); [k.add(hard([([(-.08,.0125,-.10+j*.034+.009),(.08-.03*(j%3==2),.0125,-.10+j*.034+.009),(.08-.03*(j%3==2),.0125,-.10+j*.034),(-.08,.0125,-.10+j*.034)],0)]),PLASTER,'#a89a86',m@M((s*.107,.030,0),(0,0,s*.10)),var=0) for j in range(7) if K.LOD==0]
        k.add(box(.47,.016,.32,.005),WOOD,'#7a3b34',m@M((0,.008,0)),var=0); k.add(box(.020,.006,.36,.002,False),PLASTER,'#e0463c',m@M((.012,.040,.03)),var=0)
    else: k.add(box(.17,.045,.24,.008),WOOD,ry and '#3d6fa8' or '#a8483c',m@M((0,.022,0)),var=0)
def lampion(k,x,y,z,top): # an oil lamp that hangs from the ceiling: over a table or a shelf, never where people walk, or it hangs through their hats (2 January 2027)
    k.add(tube([(x,top,z),(x,y+.20,z)],.012,4),PLAIN,IRON,var=0); k.add(lathe([(.17,.02),(.05,.20),(0,.20)],(12,7)[min(1,K.LOD)],(1,)),WOOD,'#3f6b5e',M((x,y,z)),var=0); k.add(lathe([(0,.19),(.045,.19),(.165,.02)],(12,7)[min(1,K.LOD)]),WOOD,'#f3e6c8',M((x,y,z)),var=0); k.add(lathe([(.05,-.10),(.075,-.04),(.05,.03),(.04,.19)],(10,6)[min(1,K.LOD)]),GLASS,'#ffdf9a',M((x,y,z)),var=0); k.add(lathe([(0,-.17),(.06,-.17),(.07,-.12),(.05,-.10),(0,-.10)],(10,6)[min(1,K.LOD)]),PLAIN,'#c9964a',M((x,y,z)),var=0)
def chair(k,x,z,y,ry,col): # a kitchen chair, turned to +z
    m=M((x,y,z),(0,ry,0)); [k.add(box(.05,.44,.05,.012),WOOD,col,m@M((a*.17,.22,b*.16)),var=0) for a in (1,-1) for b in (1,-1)]; k.add(box(.42,.05,.40,.016),WOOD,shade_(col,1.1),m@M((0,.44,0)),var=0); [k.add(box(.05,.46,.05,.012),WOOD,col,m@M((a*.17,.68,-.17),(-.08,0,0)),var=0) for a in (1,-1)]; [k.add(box(.32,.07,.03,.010),WOOD,shade_(col,1.1),m@M((0,.62+.18*i,-.175-.012*i)),var=0) for i in range(2)]
def queenslander_(): # morning light, a long seat under the windows, the stove, and the Book open on the table
    r=ROOM['queenslander']; k=Kit(); b=r['box']; y,t=r['y'],r['top']; W=inner(b); tr=WHITE; wall,low='#bfe6d6','#8fcdbb'; F=lambda x,w:(x-w/2,x+w/2)
    H=[[[-.43,.43,y,y+1.72],[*F(1.32,.70),y+.12,y+1.72],[*F(-1.32,.70),y+.12,y+1.72]],[[*F(.70,.70),y+.12,y+1.72],[*F(-.80,.70),y+.12,y+1.72]],[[*F(1.10,.72),y+.80,y+1.80],[*F(-.90,.72),y+.80,y+1.80]],[[*F(-.72,.72),y+.80,y+1.80],[*F(.72,.72),y+.80,y+1.80]]]
    for i,(m,a,c) in enumerate(W):
        boards(k,m,a,c,y,t,H[i],wall,seed=i,low=(y+.74,low)); rail_(k,m,a,c,y,.13,.03,tr,H[i]); rail_(k,m,a,c,y+.74,.06,.05,tr,H[i]); rail_(k,m,a,c,t-.10,.10,.06,tr)
        for j,q in enumerate(H[i]): opening(k,m,q,tr,*((1,1,0) if q[2]<y+.01 else (2,3,1) if q[2]<y+.3 else (2,2,1)),cloth=None if q[2]<y+.3 else '#f3c9a6',seed=i*3+j)
    floor_(k,b,y,'#c58f5e'); rug(k,.05,.12,y,.92,.66,['#d8604a','#f3e3c2','#3f7f8a','#f3e3c2','#e6a93f'])
    # the long seat under the left windows
    B(k,.54,.36,2.38,-1.70,y,-.15,'#e9d9b8'); [B(k,.02,.26,.70,-1.425,y+.05,-.15+q,'#d9c49c',c=.006) for q in (-.78,0,.78)]; cushion(k,.52,.11,2.34,-1.70,y+.36,-.15,'#4f9aa6'); [cushion(k,.34,.30,.13,-1.86,y+.46,z,c,HP,-.22) for z,c in ((-1.12,'#f0b64a'),(-.62,'#e06a50'),(.72,'#f3e3c2'))]
    # the stove with its kettle, tiles behind it
    B(k,.92,.10,.44,-.25,y,-1.30,'#8d6f5e',STONE); m=M((-.25,y,-1.30)); k.add(box(.80,.62,.40,.05),PLAIN,'#3c4450',m@M((0,.52,0)),var=0); [k.add(box(.07,.14,.07,.02),PLAIN,'#2c323b',m@M((a*.34,.16,c*.15)),var=0) for a in (1,-1) for c in (1,-1)]; k.add(box(.88,.06,.46,.02),PLAIN,'#4b5562',m@M((0,.86,0)),var=0)
    k.add(box(.30,.26,.03,.012,False),PLAIN,'#515c6b',m@M((-.17,.50,.20)),var=0); k.add(hard([([(.06,.38,.205),(.32,.38,.205),(.32,.60,.205),(.06,.60,.205)],0)]),GLASS,'#ff9a45',m,var=0); [k.add(box(.016,.24,.02,.004,False),PLAIN,'#2c323b',m@M((x,.49,.212)),var=0) for x in (.125,.19,.255)]
    k.add(tube([(.22,.88,-.10),(.22,2.40,-.10)],.065,(9,5)[min(1,K.LOD)]),PLAIN,'#3c4450',m,var=0); k.add(lathe([(.10,0),(.13,.03),(.12,.13),(.05,.19),(.02,.20),(.02,.23),(0,.24)],(12,7)[min(1,K.LOD)],(1,)),PLAIN,'#d8604a',m@M((-.18,.89,.02)),var=0); k.add(tube([(-.08,.97,.02),(-.01,1.05,.02)],.018,5),PLAIN,'#d8604a',m,var=0); k.add(tube([(-.28,1.03,.02),(-.24,1.16,.02),(-.12,1.16,.02),(-.08,1.03,.02)],.012,4),PLAIN,IRON,m,var=0)
    # the table in the corner: the Book lies open, tea beside it
    [B(k,.07,.78,.07,x,y,z,'#8a5a3a') for x in (.72,1.88) for z in (-1.44,-1.10)]; B(k,1.32,.07,.50,1.31,y+.78,-1.27,'#b07a4a'); book(k,1.42,y+.85,-1.24,0); cup(k,.92,y+.85,-1.18,'#fff3dd'); k.add(lathe([(.05,0),(.09,.03),(.085,.12),(.03,.15),(0,.16)],(11,7)[min(1,K.LOD)]),PLASTER,'#4f9aa6',M((.80,y+.85,-1.34)),var=0); k.add(lathe([(.05,0),(.065,.05),(.04,.15),(.045,.17),(0,.17)],8),PLASTER,'#f3e3c2',M((1.82,y+.85,-1.36)),var=0); [k.add(sheet(1,2,lambda u,v,a=a:(1.82+math.cos(a)*.12*v+(u-.5)*.04*math.sin(a),y+1.0+.20*v,-1.36+math.sin(a)*.12*v-(u-.5)*.04*math.cos(a))),LEAF,'#6fae52',var=.1) for a in np.arange(6)*1.05]; [k.add(ball(.045,7,4),PLASTER,c,M((1.82+math.cos(a)*.09,y+1.20,-1.36+math.sin(a)*.08)),var=0) for a,c in ((0,'#ffd35c'),(2.1,'#ff8fa8'),(4.2,'#ffffff'))]
    # an armchair in the other corner, a shelf, pictures
    m=M((1.64,y,.86),(0,-HP,0)); k.add(box(.66,.34,.60,.06),PLASTER,'#e0a24a',m@M((0,.24,0)),var=0); k.add(box(.66,.56,.18,.08),PLASTER,'#e0a24a',m@M((0,.62,-.24),(-.10,0,0)),var=0); [k.add(box(.14,.26,.58,.06),PLASTER,'#cf8f3a',m@M((s*.31,.50,.01)),var=0) for s in (1,-1)]; [k.add(box(.06,.10,.06,.014),WOOD,DARK,m@M((s*.25,.05,q)),var=0) for s in (1,-1) for q in (.22,-.22)]; cushion(k,.44,.12,.44,1.62,y+.40,.86,'#f3e3c2')
    m=W[2][0]; [k.add(box(.66,.035,.17,.010),WOOD,'#b07a4a',m@M((.10,y+1.42+q,.09)),var=0) for q in (.0,)]; [cup(k,-.10+i*.13,y+1.44,-1.44,c) for i,c in enumerate(('#e06a50','#fff3dd','#4f9aa6','#f0b64a'))]
    picture(k,W[3][0]@M((0,y+1.38,0)),.34,.26,'#8a5a3a','#a9d8ea',hills); picture(k,W[1][0]@M((-.05,y+1.42,0)),.24,.30,'#e9d9b8','#f7ecd0',lambda k,m:[k.add(hard([([(math.cos(a)*.05,math.sin(a)*.05+q,.001*i) for a in np.arange(8)/8*TAU],0)]),PLASTER,c,m,var=0) for i,(q,c) in enumerate(((.05,'#e06a50'),(-.05,'#4f9aa6')))])
    lampion(k,1.20,r['lamp'][1],-1.16,t); return k,ceiling(k,b,t,'#f6ecd2',tr)
def beach_(): # four boxes, one long room inside: salt, towels, and the sea through the back windows
    r=ROOM['beach']; k=Kit(); b=r['box']; y,t=r['y'],r['top']; W=inner(b); tr='#ffffff'; C=['#ffe08a','#9adcd8','#ffb3a0','#a9cdf2']; F=lambda x,w:(x-w/2,x+w/2)
    H=[[[*F(-x,1.0),y,y+1.50] for x in r['doors']],[[*F(-.15,.80),y+.66,y+1.36]],[[*F(x,1.10),y+.64,y+1.36] for x in (-3.0,2.35)]+[[*F(0,.0),9,9]],[[*F(.15,.80),y+.66,y+1.36]]]
    for i,(m,a,c) in enumerate(W):
        L=[(a,c,C[(0,3,0,0)[i]])] if i%2 else [(max(a,q*2.4-4.8 if i==2 else 4.8-(q+1)*2.4),min(c,(q+1)*2.4-4.8 if i==2 else 4.8-q*2.4),C[q]) for q in range(4)]
        for a_,c_,cl in L: boards(k,m,a_,c_,y,t,H[i],cl,h=.21,seed=i)
        rail_(k,m,a,c,y,.10,.03,tr,H[i]); rail_(k,m,a,c,t-.09,.09,.05,tr); [opening(k,m,q,tr,*((1,1,0) if q[2]<y+.01 else (3,1,1))) for q in H[i] if q[2]<9]
    floor_(k,b,y,'#d9b07c'); [rug(k,x,.05,y,.52,.40,c) for x,c in ((-2.4,['#3f8fb0','#ffffff','#3f8fb0','#ffffff']),(2.4,['#ef7f6a','#ffffff','#ef7f6a','#ffffff']))]
    for x in (-2.4,0,2.4): k.add(box(.12,.12,2.0,.02),WOOD,tr,M((x,t-.05,0)),var=0); [k.add(box(.10,t-y,.10,.02),WOOD,tr,M((x,(t+y)/2,z)),var=0) for z in (-.96,.96)] # where the boxes were joined
    for s in (1,-1): # a seat across either end
        x=s*4.36; B(k,.46,.34,1.50,x,y,-.20,tr); cushion(k,.44,.10,1.48,x,y+.34,-.20,('#ef7f6a','#3f8fb0')[s>0]); [cushion(k,.28,.26,.12,x+s*.14,y+.42,z,c,HP*s,-.2) for z,c in ((-.76,'#ffe08a'),(.36,'#ffffff'))]
    # a bench with treasures from the beach, in the middle of the back wall
    B(k,2.1,.06,.38,0,y+.74,-.81,'#c99a68'); [B(k,.07,.74,.07,x,y,-.80,'#a87a4c') for x in (-.95,0,.95)]; k.add(lathe([(.08,0),(.11,.03),(.11,.20),(.08,.24),(.08,.27)],(12,7)[min(1,K.LOD)]),GLASS,'#bfe3ea',M((-.70,y+.80,-.82)),var=0); [k.add(ball(.032,6,4),PLASTER,c,M((-.70+.05*math.cos(i*2.1),y+.84+.045*(i//3),-.82+.05*math.sin(i*2.1))),var=0) for i,c in enumerate(('#ffd9c4','#fff3dd','#f5b9a0','#ffffff','#ffd9c4','#f3e3c2'))]
    [k.add(slab([(math.cos(a)*(.10 if j%2==0 else .042),math.sin(a)*(.10 if j%2==0 else .042)) for j,a in enumerate(np.arange(10)/10*TAU+HP)],.03,.010),PLASTER,'#f0a04a',M((-.25,y+.82,-.80),(-HP,0,.3)),var=0)]; k.add(lathe([(.02,0),(.09,.05),(.07,.12),(.02,.17),(0,.18)],(9,6)[min(1,K.LOD)]),PLASTER,'#ffd9c4',M((.12,y+.87,-.82),(0,0,HP*.9)),var=0); k.add(box(.30,.12,.16,.02),WOOD,'#d9604f',M((.62,y+.86,-.82)),var=0); k.add(tube([(.50,y+.92,-.82),(.52,y+1.0,-.82),(.72,y+1.0,-.82),(.74,y+.92,-.82)],.010,4),PLAIN,IRON,var=0)
    # boards leaning, a ring, a net of floats
    for x,c,d in ((1.05,'#ef5a4a','#ffffff'),(-1.72,'#3fb0b5','#ffe08a')): m=M((x,y,-.90),(-.10,0,.05)); P=[(math.sin(a)*.20*(1 if math.cos(a)>0 else .86),.70+.70*math.cos(a)*-1) for a in np.linspace(0,TAU,(17,11)[min(1,K.LOD)])[:-1]]; P=P if tri_left(P) else P[::-1]; k.add(slab([(px,py) for px,py in P],.05,.018),PLASTER,c,m,var=0) if x<0 else None; k.add(hard([([(-.03,.10,.053),(.03,.10,.053),(.03,1.30,.053),(-.03,1.30,.053)],0)]),PLASTER,d,m,var=0) if x<0 else None
    k.add(_lathe([(.13,-.0),(.24,.035),(.30,0),(.24,-.035)],(18,10)[min(1,K.LOD)]),PLASTER,'#fff6e6',W[2][0]@M((3.70,y+1.12,.06),(HP,0,0)),var=0); [k.add(_lathe([(.125,-.0),(.24,.045),(.307,0)],4,(),a-.25,a+.25),PLASTER,'#ef5a4a',W[2][0]@M((3.70,y+1.12,.06),(HP,0,0)),var=0) for a in (0,HP,PI,-HP)]
    # a brass telescope on three legs at the window that looks over the water
    m=M((2.35,y,-.66)); [k.add(tube([(0,.86,0),(math.cos(a)*.24,0,math.sin(a)*.24)],.020,5),WOOD,'#8a5a3a',m,var=0) for a in (.5,2.6,4.7)]; q=m@M((0,.92,0),(-HP-.02,0,0)); k.add(lathe([(.030,-.28),(.045,-.27),(.045,-.02),(.058,0),(.058,.30),(.070,.31),(.070,.36),(0,.36)],(12,7)[min(1,K.LOD)],(1,4)),PLAIN,'#d9a441',q,var=0)
    [k.add(tube([(x,y+1.42,.94),(x,y+1.36,.90)],.014,4),PLAIN,IRON,var=0) for x in ()]; lampion(k,0,r['lamp'][1]-.20,-.78,t); return k,ceiling(k,b,t+.0,'#ffffff',tr)
def homestead_(): # stone, a wide hearth, the big table and an old piano
    r=ROOM['homestead']; k=Kit(); b=r['box']; y,t=r['y'],r['top']; W=inner(b); tr=WHITE; wall,low='#f3dfb6','#b98455'; F=lambda x,w:(x-w/2,x+w/2)
    H=[[[-.47,.47,y,y+1.70],[*F(1.42,.76),y+.14,y+1.74],[*F(-1.42,.76),y+.14,y+1.74]],[[*F(.62,.76),y+.77,y+1.87],[*F(-.62,.76),y+.77,y+1.87]],[[*F(1.30,.76),y+.14,y+1.74],[*F(.12,.0),9,9]],[]]
    for i,(m,a,c) in enumerate(W):
        k.add(sheet(1,1,lambda u,v:(0,0,0)),PLASTER,wall) if 0 else None; boards(k,m,a,c,y,t,H[i],wall,h=9,seed=0,low=(y+.80,low)); rail_(k,m,a,c,y,.14,.03,'#8a5a3a',H[i]); rail_(k,m,a,c,y+.80,.06,.05,'#8a5a3a',H[i]); rail_(k,m,a,c,t-.10,.10,.06,'#8a5a3a')
        for j,q in enumerate(H[i]):
            if q[2]<9: opening(k,m,q,tr,*((1,1,0) if q[2]<y+.01 else (2,3,1) if q[2]<y+.3 else (2,2,1)),cloth=None if q[2]<y+.3 else '#d8604a',seed=i*3+j)
    floor_(k,b,y,'#a8733f'); rug(k,-.35,.42,y,.82,.52,['#7a3b34','#e6c58a','#3f6b5e','#e6c58a','#b5493a'])
    # the hearth on the left wall: big stones, a fire, a beam above it
    m=W[3][0]; S=['#d9ad7c','#cfa06d','#e3bd90','#c4935e']; ST_=lambda w,h,x,y_,d=.50,i=0:k.add(box(w,h,d,.035),STONE,S[i%4],m@M((x,y+y_+h/2,d/2)),var=.06)
    n=(4,2)[min(1,K.LOD)]; [ST_(.24,.96/n-.01,s*.47,j*.96/n,.50,j+(s>0)) for s in (1,-1) for j in range(n)]; ST_(1.30,.22,0,.98,.54,2); k.add(box(1.46,.10,.62,.025),WOOD,'#7a4f30',m@M((0,y+1.25,.31)),var=0); [ST_(.86-.06*j,.36,0,1.30+.36*j,.36-.03*j,j) for j in range(3)]; k.add(hard([([(-.36,y,.05),(.36,y,.05),(.36,y+.98,.05),(-.36,y+.98,.05)],0),([(-.36,y+.012,.70),(.36,y+.012,.70),(.36,y+.012,.05),(-.36,y+.012,.05)],0)]),PLAIN,'#3b3034',m,var=0)
    [k.add(tube([m[:3,:3]@np.array([a,.07+c,.16])+m[:3,3]+np.array([0,y,0]),m[:3,:3]@np.array([d,.09+c,.30])+m[:3,3]+np.array([0,y,0])],.045,6),WOOD,DARK,var=0) for a,d,c in ((-.24,.20,0),(.22,-.18,.04))]; [k.add(hard([([(x-w/2,y+.12,z),(x+w/2,y+.12,z),(x+w*.3,y+.12+h*.6,z),(x,y+.12+h,z),(x-w*.35,y+.12+h*.5,z)],0)]),GLASS,c,m,var=0) for x,w,h,z,c in ((0,.36,.46,.20,'#ff7a30'),(-.09,.20,.32,.24,'#ffb03a'),(.10,.18,.26,.26,'#ffd35c'))]
    k.add(lathe([(.05,0),(.09,.05),(.06,.16),(.045,.18)],9),PLASTER,'#3f6b5e',m@M((-.46,y+1.30,.32)),var=0); [k.add(box(.09,.16,.12,.01),WOOD,c,m@M((.28+i*.10,y+1.38,.30)),var=0) for i,c in enumerate(('#3d6fa8','#d8604a','#e6a93f'))]
    # the table with bread and cups, three chairs
    tx,tz=1.15,-.04; B(k,1.30,.07,.68,tx,y+.70,tz,'#b07a4a'); [B(k,.08,.70,.08,tx+a*.54,y,tz+c*.24,'#8a5a3a') for a in (1,-1) for c in (1,-1)]; chair(k,1.15,.62,y,PI,'#3f6b5e'); chair(k,1.15,-.72,y,0,'#3f6b5e'); chair(k,2.02,-.04,y,-HP,'#3f6b5e')
    V,F_,*E_=ball(.10,9,6); k.add((np.asarray(V)*[1.7,.75,1],F_,*E_),PLASTER,'#c98a4a',M((tx-.12,y+.83,tz)),var=0); k.add(box(.46,.025,.26,.008),WOOD,'#e0b880',M((tx-.12,y+.78,tz)),var=0); cup(k,tx+.34,y+.77,tz+.16,'#d8604a'); cup(k,tx+.40,y+.77,tz-.18,'#fff3dd'); k.add(lathe([(.06,0),(.08,.06),(.07,.18),(.08,.24),(.06,.24)],10),PLASTER,'#fff3dd',M((tx+.18,y+.77,tz-.04)),var=0)
    # the piano at the back wall
    m=M((-.66,y,-1.07)); k.add(box(1.00,.98,.36,.03),WOOD,'#7a4f30',m@M((0,.52,-.02)),var=0); k.add(box(1.06,.05,.42,.014),WOOD,'#8f5f3b',m@M((0,1.03,0)),var=0); k.add(box(.96,.06,.24,.012),WOOD,'#8f5f3b',m@M((0,.62,.25)),var=0); k.add(hard([([(-.44,.655,.36),(.44,.655,.36),(.44,.655,.17),(-.44,.655,.17)],0)]),PLASTER,'#fff8e6',m,var=0)
    [k.add(box(.030,.022,.11,.004,False),PLAIN,'#2c2a30',m@M((-.40+.0628*i,.666,.22)),var=0) for i in range(14) if i%7 not in (2,6) and K.LOD==0]; [k.add(box(.06,.60,.06,.012),WOOD,'#7a4f30',m@M((s*.44,.30,.32)),var=0) for s in (1,-1)]; k.add(box(.34,.24,.015,.004),PLASTER,'#fff8e6',m@M((0,.84,.175),(-.15,0,0)),var=0)
    k.add(lathe([(0,.44),(.16,.44),(.17,.48),(.15,.50),(0,.50)],(12,8)[min(1,K.LOD)]),WOOD,'#b5493a',M((-.66,y,-.52)),var=0); k.add(tube([(-.66,y,-.52),(-.66,y+.45,-.52)],.035,6),WOOD,'#7a4f30',var=0); k.add(lathe([(.15,0),(.13,.03),(.03,.05)],10),WOOD,'#7a4f30',M((-.66,y,-.52)),var=0)
    picture(k,W[2][0]@M((-.66,y+1.50,0)),.40,.28,'#8a5a3a','#ffd9a0',hills); lampion(k,tx,r['lamp'][1]-.15,tz,t); return k,ceiling(k,b,t,'#e6c99a','#8a5a3a')
def leaf_door(w,h,col,light=None,cross=0): # a door by itself, hinged at x = 0, seen from both sides: two panels below, glass or two more above
    k=Kit(); k.add(box(w,h,.05,.012),WOOD,col,M((w/2,h/2,0)),var=.02,slot=3)
    for s in (1,-1):
        m=M((w/2,0,0),(0,0 if s>0 else PI,0))
        if cross: [k.add(box(w-.08,.09,.03,.010,False),WOOD,'#ffffff',m@M((0,y,.035)),var=0) for y in (.14,h-.14)]; k.add(sweep([(-w/2+.10,.18,.035),(w/2-.10,h-.18,.035)],.09,.03,.010,up=(0,0,1)),WOOD,'#ffffff',m,var=0)
        else: [k.add(box(w*.33,l,.02,.008,False),GLASS if light and y>h/2 else WOOD,light[0] if light and y>h/2 else shade_(col,1.14),m@M((q*w*.235,y,.030)),var=0,slot=0 if light and y>h/2 else 3) for q in (1,-1) for y,l in ((h*.24,h*.30),(h*.68,h*.40))]
        k.add(ball(.045,7,5),PLAIN,'#e6b34a',M((w*.90,h*.47,.055*s)),var=0)
    return k
DOORS=dict(queenslander=lambda:leaf_door(.86,1.72,'#e9b32e',['#e98a6d']),beach=lambda:leaf_door(.50,1.50,'#2f8fb0',cross=1),homestead=lambda:leaf_door(.94,1.70,'#b5493a'))
NAMES=[n+e for n in ROOM for e in ('','-door')]
def made(name,l): # points, colours, light: the room is lit through its own windows and by its open roof's sky
    fine(l); K.lod(l)
    if name.endswith('-door'): return build(DOORS[name[:-5]](),cull=False,rays=24)
    k,c=globals()[name+'_'](); n=len(k); a=build(Kit([dict(p) for p in k]),cull=False,rays=48,pull=.12); f=Kit([dict(p) for p in k]+[dict(p) for p in c]); d=build(f,cull=False,rays=32,pull=.12); m=len(a['P']); d['AO'][:m]=np.maximum(d['AO'][:m],a['AO']*.82+.10); d['AO'][m:]=np.maximum(d['AO'][m:],.55); return d
if __name__=='__main__': d=made(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); print(sys.argv[1],len(d['P']),'points',len(d['F']),'triangles'); save(d,sys.argv[2])
