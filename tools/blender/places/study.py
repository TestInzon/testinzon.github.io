"""study.py OUTDIR [samples] : the detective's room, two floors above the street, and the old town round it. y=0 is the floor of the room, the street lies 7.4 m below.
One world: the great window looks out on the street, and from the street one looks in on the table itself."""
from land import *
from lodge import books,shelf_,sofa
W=World(); A,H=8.6,7.8; ST=-7.4; WOOD,WOOD2,TRIM,GOLD='#5b3420','#4a2a1a','#7b4c30','#d9a441'; PA,PB='#2a5c67','#24505a'
gnd,near,far=sectors(mid_r=58)
def split(vf,col,by=gnd,**o):
    V,F=np.asarray(vf[0],float),np.asarray(vf[1],int); c=V[F].mean(1); nm=np.array([by(a,b) for a,_,b in c]); [W[q].add((V,F[nm==q]),col,**o) for q in sorted(set(nm))]
def wm(s): return M((0,0,0),(0,[0,-HP,PI,HP][s],0)) @ M((0,0,-A)) # a wall's own space: x along it, z into the room. 0 back, 1 right, 2 front, 3 left
WY0,WY1=1.95,6.75; HOLES={0:[(-2.9,2.9)],1:[],2:[(4.3,7.5)],3:[(4.9,7.6)]}; DX=-2.4 # the door, in the front wall
def put(s,x,p,part=None): m=wm(s); c=m @ np.array([x,0,0,1]); W[part or near(c[0],c[2])].put(p,m)
def walls():
    for s in range(4):
        n=17; w=2*A/n
        for i in range(n):
            x0,x1=-A+i*w,-A+(i+1)*w; col=PA if i%2 else PB; cuts=[(x0,x1,1.95,H)]
            for a,b,top_ in [(a,b,WY1) for a,b in HOLES[s]]+([(-DX-1.18,-DX+1.18,4.9)] if s==2 else []):
                q=[]
                for u0,u1,v0,v1 in cuts:
                    lo,hi=max(u0,a),min(u1,b)
                    if hi-lo<.02: q.append((u0,u1,v0,v1)); continue
                    if lo-u0>.02: q.append((u0,lo,v0,v1))
                    if u1-hi>.02: q.append((hi,u1,v0,v1))
                    q.append((lo,hi,top_,v1))
                cuts=q
            p=Piece()
            for u0,u1,v0,v1 in cuts:
                if v1-v0<.02: continue
                V,F=grid(1,max(1,int((v1-v0)/1.3)),lambda u,v:(u0+(u1-u0)*u,v0+(v1-v0)*v,0)); p.add((V,F if normals(V,F)[0][2]>0 else F[:,::-1]),col,var=.02)
            put(s,(x0+x1)/2,p)
        w=2*A/11; L=[(-A+(i+.5)*w,w) for i in range(11)]
        if s==2: L=[(x,q) for x,q in L if abs(x+DX)>w*.98]; e=[-A+i*w for i in range(12)]; a=max(v for v in e if v<-DX-1.18); b=min(v for v in e if v>-DX+1.18); L+=[((a-DX-1.18)/2,-DX-1.18-a),((b-DX+1.18)/2,b+DX-1.18)]; L=[(x,q) for x,q in L if q>.03]; have=sorted((x-q/2,x+q/2) for x,q in L)
        for x,q in L:
            k=min(1,q/w); p=Piece(); p.add(plain(q,1.9,.10),WOOD,M((x,.95,-.04)))
            if q>.9: p.add(box(q-.34,1.22,.09,.04),'#6d4229',M((x,.95,.04))); p.add(box(q-.64,.92,.05,.03),'#7a4c30',M((x,.95,.09)),opt=1)
            p.add(box(q+.02,.13,.26,.03),TRIM,M((x,1.93,.08))); p.add(box(q+.02,.26,.18,.03),WOOD2,M((x,.13,.06))); put(s,x,p)
        for i in range(11): x=-A+(i+.5)*w; p=Piece(); p.add(box(w+.02,.16,.22,.04),TRIM,M((x,H-.62,.05))); p.add(box(w+.02,.34,.34,.06),WOOD2,M((x,H-.16,.10))); put(s,x,p)
def window(s,a,b,cur='#8f2a38'):
    p=Piece(); cx,w=(a+b)/2,b-a; cy,h=(WY0+WY1)/2,WY1-WY0; n=max(2,int(round(w/1.45)))
    for x in (a,b): p.add(box(.24,h+.4,.62,.05),TRIM,M((x,cy,-.18)))
    for y in (WY0-.04,WY1+.04): p.add(box(w+.45,.24,.62,.05),TRIM,M((cx,y,-.18)))
    for i in range(1,n): p.add(box(.10,h,.16,.03),TRIM,M((a+w*i/n,cy,-.18)))
    for y in (WY0+h*.40,WY0+h*.72): p.add(box(w,.09,.14,.03),TRIM,M((cx,y,-.18)))
    p.add(box(w+.9,.10,.66,.04),'#8a5636',M((cx,WY0,.24)))
    for k,x0 in ((1,b+.16),(-1,a-.16)):
        ww=.95; V,F=grid(14,8,lambda u,v:(x0-k*(ww-.50*math.sin(min(1,v*1.25)*PI)**2)*u,WY1+.46-(h+2.0)*v,.36+.09*math.sin(u*TAU*3.2)*(1-.3*math.sin(v*PI)))); F=F if k<0 else F[:,::-1]; p.add((V,F[:,::-1]),cur,var=.03,low=(0,WY1,.80)); p.add((V-[0,0,.02],F),cur,var=0,opt=1); p.add(box(.56,.10,.22,.03),GOLD,M((x0-k*.26,WY0+h*.30,.38)))
    p.add(tube([(a-.75,WY1+.48,.38),(b+.75,WY1+.48,.38)],.055,7),GOLD); [p.add(ball(.10,8,6),GOLD,M((x,WY1+.48,.38))) for x in (a-.82,b+.82)]; put(s,cx,p)
    q=Piece(); o=M((0,0,-.62)); 
    for x in (a-.2,b+.2): q.add(box(.34,h+.8,.24,.05),'#e4d6bd',M((x,cy,-.62)))
    q.add(box(w+1.2,.40,.44,.06),'#e4d6bd',M((cx,WY0-.24,-.68))); q.add(box(w+1.2,.40,.40,.06),'#e4d6bd',M((cx,WY1+.26,-.66))); q.add(slab([(-.35,-.3),(.35,-.3),(.22,.45),(-.22,.45)],.3,.03),'#cdbca0',M((cx,WY1+.4,-.72))); put(s,cx,q,'skin')
def board():
    p=Piece(); p.add(box(5.4,3.3,.14,.05),TRIM,M((0,0,0))); p.add(plain(5.1,3.0,.04),'#c99a63',M((0,0,.07)),var=0); pins=[]
    sil=lambda x,y,c,T:(p.add(ball(1,10,7),c,T @ M((x,y+.06,.0),(0,0,0),(.12,.13,.012)),var=0),p.add(ball(1,10,6),c,T @ M((x,y-.18,.0),(0,0,0),(.21,.14,.012)),var=0))
    for i in range(11):
        x=(i%4-1.5)*1.2+(R(i)-.5)*.3; y=(1-i//4)*.93+(R(i+5)-.5)*.2; T=M((x,y,.11),(0,0,(R(i+9)-.5)*.35)); note=i%3==1; p.add(plain(.70,.78,.02),'#ffe9a8' if note else '#f6efe0',T,var=0)
        if note: [p.add(plain(.46-.12*(j%2),.035,.006),'#8a7a5a',T @ M((-.03*(j%2),.18-j*.12,.013)),var=0) for j in range(4)]
        else: p.add(plain(.58,.56,.006),['#7f95a8','#a88f7a','#8fa58a','#9a8aa8'][i%4],T @ M((0,.04,.013)),var=0); sil(0,.02,['#33404e','#4a382c','#35452f','#3f3350'][i%4],T @ M((0,0,.018)))
        p.add(ball(.035,6,4),['#e0403c','#3f86b0','#ffd35c'][i%3],M((x,y+.31,.15))); pins.append((x,y+.31))
    for a,b in ((0,5),(5,2),(2,7),(5,9),(9,10),(4,5)): p.add(tube([(*pins[a],.16),(*pins[b],.16)],.013,4,caps=False),'#e0403c',var=0)
    p.add(ring(.36,.022,18,4),'#e0403c',M((*np.add(pins[5],[0,-.34]),.13),(HP,0,0),(1,1,1.1))); return p
def face3(a,b,z,n): V,F=grid(n,n,lambda u,v:(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*v,z)); return V,(F if normals(V,F)[0][2]>0 else F[:,::-1])
def fire_():
    p=Piece(); B_=['#9a5a46','#8a4e3e','#a8664e']; HH=H
    p.add(plain(3.3,3.0,.60),'#94705e',M((0,1.5,.20))); 
    for r in range(9):
        for i in range(7 if r%2 else 6):
            x=(-1.5+i*.5) if r%2 else (-1.25+i*.5); y=.17+r*.32
            if r<6 and abs(x)<1.0: continue
            p.add(box(.47,.29,.14,.03),B_[int(R(r*7+i)*3)],M((max(-1.52,min(1.52,x)),y,.50)),var=.08)
    p.add(plain(2.0,1.92,.1),'#1d1214',M((0,.98,.47))); p.add(face3((-.95,.05),(.95,1.85),.53,5),'#4a2c24',var=0); [p.add(box(.26,2.0,.34,.05),'#c9b8a0',M((k*1.10,1.0,.56))) for k in (1,-1)]; p.add(box(2.6,.34,.38,.06),'#c9b8a0',M((0,2.10,.57))); p.add(slab([(-.2,-.2),(.2,-.2),(.28,.24),(-.28,.24)],.2,.03),'#e4d6bd',M((0,2.14,.80)))
    p.add(box(4.0,.22,1.06,.06),TRIM,M((0,3.02,.42))); [p.add(box(.22,.40,.7,.05),TRIM,M((k*1.55,2.76,.42))) for k in (1,-1)]; p.add(box(3.6,.14,1.3,.04),'#8d8488',M((0,.07,1.0)))
    for r in range(int((HH-3.2)/.34)): [p.add(box(.52,.31,.12,.03),B_[int(R(r*5+i+90)*3)],M((-.78+i*.52+(.13 if r%2 else -.13),3.32+r*.34,.36)),var=.08) for i in range(4)]
    p.add(plain(2.1,HH-3.1,.5),'#94705e',M((0,(HH+3.1)/2,.05)))
    for i in range(4): a=(i-1.5)*.4; p.add(tube([(a*1.2,.26,1.0),(a*.4,.44,.74),(a*.1,.62,.62)],.085,7,.06),'#4a3022',glow=('#ff5a18',.35,'#ff5a18',.05))
    p.add(box(1.2,.08,.5,.03),'#ff8a3a',M((0,.20,.76)),glow=('#ff6a20',2.4,'#ff8a40',.5),var=0); [p.add(tube([(k*.8,.12,1.30),(k*.8,.62,1.30)],.035,6),GOLD) for k in (1,-1)]; p.add(tube([(-.8,.40,1.30),(.8,.40,1.30)],.022,5),GOLD)
    p.add(ball(.20,12,8),GOLD,M((-1.3,3.42,.45))); p.add(lathe([(0,0),(.16,0),(.05,.10),(.05,.14)],10),GOLD,M((-1.3,3.13,.45)))
    for x,h in ((1.40,.50),(1.08,.34)): p.add(lathe([(.12,0),(.13,.03),(.05,.06),(.05,.10)],10),GOLD,M((x,3.13,.45))); p.add(cyl(.055,.055,h,8),'#f6efdc',M((x,3.2,.45))); p.add(ball(1,6,5),'#ffd070',M((x,3.27+h,.45),(0,0,0),(.03,.06,.03)),glow=('#ffc060',9,'#ffd070',.6),var=0)
    p.add(box(1.9,1.5,.10,.05),GOLD,M((0,4.35,.46))); p.add(quad(1.64,1.24,.52),'#7fa0a8',M((0,4.35,0)),var=0); p.add(([(-.82,-.3,.525),(.82,-.3,.525),(.82,-.62,.525),(-.82,-.62,.525)],[(0,2,1),(0,3,2)]),'#4f6e5a',M((0,4.35,0)),var=0); p.add(slab([(-.35,-.32),(.35,-.32),(.24,-.12),(-.24,-.12)],.02,.004),'#8a4a2c',M((0,4.35,.53))); p.add(([(-.02,-.1,.55),(-.02,.42,.55),(-.30,-.06,.55),(.03,-.1,.55),(.03,.36,.55),(.28,-.06,.55)],[(0,1,2),(3,5,4)]),'#fff6e4',M((0,4.35,0)),var=0); return p
def clock():
    p=Piece(); p.add(box(1.5,.7,.62,.06),WOOD,M((0,.35,.32))); p.add(box(1.2,3.1,.46,.05),WOOD,M((0,2.2,.26))); p.add(box(1.45,1.45,.60,.07),WOOD,M((0,4.35,.32))); p.add(slab([(-.80,0),(.80,0),(.55,.22),(.18,.34),(0,.56),(-.18,.34),(-.55,.22)],.5,.04),WOOD2,M((0,5.06,.32))); p.add(ball(.09,8,6),GOLD,M((0,5.66,.32)))
    p.add(lathe([(.56,0),(0,0)],26),'#f8f1e0',M((0,4.35,.632),(HP,0,0)),var=0); p.add(ring(.57,.05,28,6),GOLD,M((0,4.35,.65),(HP,0,0))); [p.add(plain(.035 if i%3 else .05,.07 if i%3 else .13,.01),'#3a2114',M((math.sin(i*TAU/12)*.45,4.35+math.cos(i*TAU/12)*.45,.642),(0,0,-i*TAU/12)),var=0) for i in range(12)]
    p.add(plain(.78,2.3,.02),'#1d0f0a',M((0,2.2,.495)),var=0); [p.add(box(.07,2.4,.06,.02),GOLD,M((k*.40,2.2,.51))) for k in (1,-1)]; [p.add(box(.87,.07,.06,.02),GOLD,M((0,y,.51))) for y in (1.0,3.4)]; [p.add(cyl(.07,.07,.5,8),GOLD,M((k*.2,2.5,.55))) for k in (1,-1)]; return p
def gramophone():
    p=Piece(); p.add(box(1.5,1.35,1.15,.06),'#6d4229',M((0,.70,0))); [p.add(box(.60,1.0,.06,.04),'#8a5636',M((k*.35,.72,.58))) for k in (1,-1)]; [p.add(ball(.04,6,4),GOLD,M((k*.08,.75,.64))) for k in (1,-1)]; p.add(box(1.02,.34,.92,.05),'#8a5636',M((0,1.55,.05))); p.add(ring(.46,.02,20,4),GOLD,M((0,1.74,.08))); p.add(tube([(.38,1.75,-.25),(.40,1.95,-.30),(.18,1.98,-.02),(.10,1.80,.10)],.025,5),GOLD)
    h=Piece(); h.add(lathe([(.05,0),(.07,.35),(.15,.70),(.34,.98),(.62,1.16),(.74,1.18)],20),GOLD); h.add(lathe([(.72,1.200),(.62,1.182),(.35,1.01),(.16,.74),(.06,.42)],20),'#b8742a'); [h.add(tube([(math.cos(a)*.06,.1,math.sin(a)*.06),(math.cos(a)*.16,.70,math.sin(a)*.16),(math.cos(a)*.73,1.185,math.sin(a)*.73)],.012,4),'#b9802e',opt=1) for a in np.arange(10)*TAU/10]; p.put(h,M((.10,1.95,-.42),(.62,0,.10))); return p
def door(): p=Piece(); [p.add(box(.24,4.95,.62,.05),TRIM,M((k*1.24,2.45,-.12))) for k in (1,-1)]; p.add(box(2.8,.28,.70,.05),TRIM,M((0,4.98,-.10))); p.add(box(3.0,.12,.5,.04),'#8a5636',M((0,5.16,.08))); p.add(plain(2.3,.03,.7),'#6a452a',M((0,.012,-.2))); return p
def hall(): # behind the door: a landing, a lamp, the stairs down
    X0,X1,Z0,Z1,h=-4.9,.1,A+.02,A+4.4,5.3; q=Piece(); inn=lambda V,F,n:(V,F if np.dot(normals(V,F)[0],n)>0 else np.asarray(F)[:,::-1])
    G=lambda f,n,a=5,b=5:inn(*grid(a,b,f),n)
    q.add(G(lambda u,v:(X0+(X1-X0)*u,0,Z0+(Z1-Z0)*v),(0,1,0)),'#6e4226'); q.add(G(lambda u,v:(X0+(X1-X0)*u,h,Z0+(Z1-Z0)*v),(0,-1,0)),'#dccba9')
    for x,n in ((X0,1),(X1,-1)): q.add(G(lambda u,v:(x,1.9+(h-1.9)*v,Z0+(Z1-Z0)*u),(n,0,0)),'#b8874a'); q.add(plain(.12,1.9,Z1-Z0),WOOD,M((x+n*.04,.95,(Z0+Z1)/2))); q.add(box(.2,.13,Z1-Z0,.03),TRIM,M((x+n*.08,1.93,(Z0+Z1)/2)))
    q.add(G(lambda u,v:(X0+(X1-X0)*u,1.9+(h-1.9)*v,Z1),(0,0,-1)),'#b8874a'); q.add(plain(X1-X0,1.9,.12),WOOD,M(((X0+X1)/2,.95,Z1-.04))); q.add(box(X1-X0,.13,.2,.03),TRIM,M(((X0+X1)/2,1.93,Z1-.08)))
    lodgepic(q2:=Piece(),0,0,1.1,1.4,'#7fa0a8','#4f6e5a'); q.put(q2,M((-2.4,3.4,Z1),(0,PI,0))); q.add(lathe([(.30,-.1),(.22,.08),(.08,.2),(0,.2)],14),'#8f2a38',M((-2.4,4.6,A+2.4))); q.add(ball(.12,8,6),'#ffe2a6',M((-2.4,4.5,A+2.4)),glow=('#ffc870',8,'#fff0cc',.5),var=0); q.add(tube([(-2.4,4.8,A+2.4),(-2.4,h,A+2.4)],.02,4),GOLD); W['near8'].put(q)
    o=Piece(); br='#85544a'; T='#e4d6bd'; a,b,c,d=X0-.3,X1+.3,A+.6,Z1+.4; o.add(G(lambda u,v:(a+(b-a)*u,ST+(6.4-ST)*v,d),(0,0,1),4,6),br); [o.add(G(lambda u,v:(x,ST+(6.4-ST)*v,c+(d-c)*u),(n,0,0),3,6),br) for x,n in ((a,-1),(b,1))]; o.add(plain(b-a+.4,.3,d-c+.3),T,M(((a+b)/2,6.4,(c+d)/2))); V=[(a-.2,6.55,d+.2),(b+.2,6.55,d+.2),(b+.2,6.55,c),(a-.2,6.55,c),((a+b)/2,8.4,c+.2),((a+b)/2,8.4,d-1.4)]; o.add((V,[(0,1,5),(1,2,4),(1,4,5),(3,0,5),(3,5,4)]),'#4f5468'); [o.add(quad(1.2,2.0,.03),'#4a5a78',M(((a+b)/2,y,d)),glow=('#ffc46a',2.0,'#a9c8de',.22),var=0) for y in (-4.0,1.9)]; W['skin'].put(o)
def stand():
    p=Piece(); p.add(lathe([(.50,0),(.48,.08),(.12,.16),(.07,.4),(.06,3.7),(.10,3.85),(0,3.95)],12),WOOD2); [p.add(tube([(0,3.45,0),(math.cos(a)*.26,3.55,math.sin(a)*.26),(math.cos(a)*.40,3.80,math.sin(a)*.40)],.04,6),WOOD2) for a in np.arange(4)*HP]
    p.add(lathe([(.10,0),(.34,.25),(.40,1.2),(.33,1.9),(.18,2.15),(.05,2.2)],12),'#8a6a48',M((.24,1.45,.10),(0,0,.04),(1,1,.62))); p.add(lathe([(.36,1.18),(.42,1.24),(.36,1.32)],12),'#6b4e34',M((.24,1.45,.10),(0,0,.04),(1.02,1,.66))); p.add(box(.12,1.0,.05,.02),'#6b4e34',M((.24,2.3,.36)))
    p.add(lathe([(.42,.02),(.40,.0),(.24,.05),(.22,.22),(.14,.30),(0,.28)],16),'#5b4436',M((-.10,3.80,-.02),(.1,0,.12))); p.add(ring(.235,.03,16,5),'#2a1d18',M((-.10,3.88,-.02),(.1,0,.12))); return p
def desk():
    p=Piece(); p.add(box(3.0,.12,1.4,.04),'#7b4c30',M((0,1.55,0))); p.add(plain(2.5,.02,1.0),'#2f5a4a',M((0,1.615,0))); [p.add(box(.8,1.45,1.25,.05),WOOD,M((k*1.02,.75,0))) for k in (1,-1)]; [p.add(box(.62,.36,.05,.03),'#6d4229',M((k*1.02,.35+j*.42,.64))) for k in (1,-1) for j in range(3)]; [p.add(ball(.035,5,4),GOLD,M((k*1.02,.35+j*.42,.70))) for k in (1,-1) for j in range(3)]
    p.add(lathe([(.18,0),(.16,.05),(.04,.08),(.035,.55)],12),GOLD,M((-1.0,1.62,-.2))); p.add(lathe([(.34,0),(.30,.14),(.10,.24),(0,.25)],16),'#2f7a5a',M((-1.0,2.10,-.2))); p.add(lathe([(.32,.005),(0,.12)][::-1],14),'#fff0c0',M((-1.0,2.10,-.2)),glow=('#ffc870',5,'#fff0cc',.4),var=0)
    t=Piece(); t.add(box(.78,.20,.60,.05),'#2f2b38',M((0,.10,0))); t.add(cyl(.09,.09,.86,10),'#46424f',M((.43,.30,-.16),(0,0,HP))); t.add(plain(.54,.46,.015),'#fbf6e6',M((0,.52,-.20),(-.25,0,0)),var=0); [t.add(cyl(.028,.028,.03,6),'#efe6d2',M((-.27+i*.09,.20+.02*(2-j),.06+j*.09)),opt=i%2) for i in range(7) for j in range(3)]; p.put(t,M((.2,1.62,.05),(0,.15,0)))
    for i in range(6): p.add(plain(.52,.012,.68),['#fbf6e6','#ffe9a8','#f1e6cc'][i%3],M((1.0+.05*R(i),1.63+i*.013,.05),(0,(R(i+2)-.5)*.5,0)),var=0)
    [p.add(box(.7-.05*i,.10,.5,.02),['#8f2a38','#2f5d6b','#c48a3a'][i],M((-.35,1.67+i*.10,-.42),(0,.2*i,0))) for i in range(3)]; return p
def lodgepic(p,x,y,w,h,c,c2): # a gilt frame, hills under an evening sun, a little house
    T=M((x,y,0)); p.add(box(w,h,.08,.04),GOLD,M((x,y,.05))); a,b=w/2-.1,h/2-.1; q=lambda P,z,c_:p.add((lambda V,F:(V,F if normals(V,F)[0][2]>0 else F[:,::-1]))(np.array([(u,v,z) for u,v in P],float),np.array([(0,i,i+1) for i in range(1,len(P)-1)])),c_,T,var=0)
    q([(-a,-b),(a,-b),(a,b),(-a,b)],.095,'#f0c890'); q([(-a,b*.1),(a,b*.1),(a,b),(-a,b)],.097,c); q([(a*.35+math.cos(t)*a*.20,b*.25+math.sin(t)*a*.20) for t in np.arange(14)*TAU/14],.100,'#ffe9a8'); q([(-a,-b*.5),(a,-b*.6),(a,b*.05),(a*.5,b*.28),(0,-b*.02),(-a*.5,b*.38),(-a,b*.1)][::-1],.103,c2); q([(-a,-b),(a,-b),(a,-b*.45),(a*.3,-b*.25),(-a*.4,-b*.5),(-a,-b*.3)],.106,'#6f8a52'); q([(-a*.45,-b*.55),(-a*.10,-b*.55),(-a*.10,-b*.25),(-a*.45,-b*.25)],.109,'#f3ead6'); q([(-a*.52,-b*.25),(-a*.03,-b*.25),(-a*.27,-b*.02)],.111,'#a84a3a')
def ceiling():
    for i in range(16): z=-A+(i+.5)*2*A/16; [W[near(x,z)].add((lambda q:(q[0],q[1] if normals(*q)[0][1]<0 else q[1][:,::-1]))(grid(1,1,lambda u,v:(x-2.15+4.3*u,H+.02,z-.53+1.06*v))),['#e2d3b6','#dccba9'][i%2],var=.02) for x in (-6.45,-2.15,2.15,6.45)]
    for x in (-5,0,5): [W[near(x,z)].add(box(.42,.36,4.3,.05),WOOD2,M((x,H-.12,z))) for z in (-6.45,-2.15,2.15,6.45)]
    p=Piece(); p.add(ring(.9,.10,26,6),'#efe2c4',M((0,H-.02,0))); p.add(ring(.5,.07,20,6),'#efe2c4',M((0,H-.03,0))); W[near(0,-1)].put(p)
# ---------------------------------------------------------------- the town
BRICK=['#8f5a4c','#a87a5a','#7f6a78','#b08a6a','#6f7a8a','#9a6a5e','#c2a37e','#7a8478']; ROOFC=['#4f5468','#6b4640','#57606e','#5e4a55','#44505e']; SHOP=['#2f6472','#8f2a38','#4d6b46','#c9803c','#5a3d6b','#274060']
def house(seed,w,h,d,sides=(0,),shop=False,fine=False): # its front to z; sides: which faces have windows (0 front, 1 right, 2 back, 3 left)
    pc=Piece(); r=lambda n:R(seed*5.3+n); c=BRICK[seed%8]; T='#e4d6bd' if seed%3 else '#cbbba4'; pc.add(plain(w,h,d),c,M((0,h/2,0)),low=(0,h*.35,.86)); pc.add(plain(w+.35,.34,d+.35),T,M((0,h,0))); fl=max(2,int(round((h-3.2)/2.9))); k=seed%4; rc=ROOFC[seed%5]
    if k==0: V=[(-w/2,h,-d/2),(w/2,h,-d/2),(w/2,h,d/2),(-w/2,h,d/2),(-w/2,h+2.7,0),(w/2,h+2.7,0)]; pc.add((V,[(3,2,5),(3,5,4),(1,0,4),(1,4,5)]),rc); pc.add((V,[(2,1,5),(0,3,4)]),c)
    elif k==1: e=1.2; V=[(-w/2,h,-d/2),(w/2,h,-d/2),(w/2,h,d/2),(-w/2,h,d/2),(-w/2+e,h+2.6,-d/2+e),(w/2-e,h+2.6,-d/2+e),(w/2-e,h+2.6,d/2-e),(-w/2+e,h+2.6,d/2-e)]; pc.add((V,[(3,2,6),(3,6,7),(2,1,5),(2,5,6),(1,0,4),(1,4,5),(0,3,7),(0,7,4),(7,6,5),(7,5,4)]),rc); [pc.add(plain(1.0,1.2,.8),T,M((x,h+1.2,d/2-.5))) for x in ((-w*.22,w*.22) if w>6 else (0,))]; [pc.add(quad(.64,.8,d/2-.08),'#5b6a86',M((x,h+1.2,0)),glow=('#ffc46a',2.0 if r(x)>.45 else .1,'#a9c4d8',.2),var=0) for x in ((-w*.22,w*.22) if w>6 else (0,))]
    elif k==2: pc.add(plain(w,.7,.3),c,M((0,h+.35,d/2-.15))); pc.add(plain(.3,.7,d),c,M((w/2-.15,h+.35,0))); pc.add(plain(.3,.7,d),c,M((-w/2+.15,h+.35,0))); pc.add(cyl(1.0,1.0,1.7,9),'#7a5a44',M((w*.18,h+.9,-d*.12))); pc.add(lathe([(1.2,0),(0,.9)],9),'#5b4638',M((w*.18,h+2.6,-d*.12))); [pc.add(plain(.12,.9,.12),'#4a4048',M((w*.18+a,h+.45,-d*.12+b))) for a in (.6,-.6) for b in (.6,-.6)]
    else: V=[(-w/2,h,d/2),(w/2,h,d/2),(0,h+3.4,d/2),(-w/2,h,-d/2),(w/2,h,-d/2),(0,h+3.4,-d/2)]; pc.add((V,[(0,1,2),(4,3,5)]),c); pc.add((V,[(1,4,5),(1,5,2),(3,0,2),(3,2,5)]),rc); pc.add(quad(1.1,1.2,d/2+.03),'#5b6a86',M((0,h+1.0,0)),glow=('#ffc46a',2.2,'#a9c4d8',.2),var=0)
    [pc.add(plain(.8,2.8,.8),'#7d5648',M((x*w*.36,h+1.5,-d*.22))) # its foot is under every kind of roof (tests/scenes.mjs, feet)
      for x in ((1,) if seed%2 else (-1,))]
    for s in sides:
        m=M((0,0,0),(0,s*HP,0)); ww,dd=(w,d) if s%2==0 else (d,w); n=max(2,int(ww/2.0))
        for j in range(fl):
            y=3.2+(j+.52)*(h-3.4)/fl
            for i in range(n):
                x=ww*((i+.5)/n-.5); on=r(s*91+j*13+i*3); g=['#ffc46a','#ffdf9a','#ffb060'][int(on*37)%3]; pc.add(quad(.98,1.55,dd/2+.05),'#4a5a78',m @ M((x,y,0)),var=0,glow=(g,2.3 if on>.52 else .06,'#a9c8de',.22))
                if fine: pc.add(box(1.24,.16,.24,.03),T,m @ M((x,y-.86,dd/2+.06)),opt=1); pc.add(box(1.24,.14,.16,.03),T,m @ M((x,y+.86,dd/2+.04)),opt=1); pc.add(plain(.05,1.55,.05),T,m @ M((x,y,dd/2+.07)),opt=1); pc.add(plain(.98,.05,.05),T,m @ M((x,y+.15,dd/2+.07)),opt=1)
        if s==0 and shop:
            sc=SHOP[seed%6]; pc.add(plain(w-.5,2.5,.12),'#3a3340',M((0,1.35,d/2+.02))); pc.add(quad(w-1.0,1.7,d/2+.10),'#ffdc9a',M((0,1.5,0)),glow=('#ffc878',2.6,'#cfe0ea',.25),var=0); [pc.add(plain(.12,2.5,.2),sc,M((x,1.35,d/2+.1))) for x in np.linspace(-w/2+.35,w/2-.35,4)]; pc.add(box(w-.3,.55,.26,.04),sc,M((0,2.9,d/2+.12)))
            if seed%2: 
                q=int((w-.6)/.55)
                for i in range(q): x0=-w/2+.3+i*(w-.6)/q; x1=x0+(w-.6)/q; V=[(x0,2.62,d/2+.2),(x1,2.62,d/2+.2),(x1,2.05,d/2+1.5),(x0,2.05,d/2+1.5)]; pc.add((V,[(0,2,1),(0,3,2),(0,1,2),(0,2,3)]),[sc,'#f3ead6'][i%2],var=0)
    return pc
def street(meta):
    X=150
    def road(x0,x1,z0,z1,part,nx,nz): V,F=grid(nx,nz,lambda u,v:(x0+(x1-x0)*u,ST,z0+(z1-z0)*v)); F=F if normals(V,F)[0][1]>0 else F[:,::-1]; W[part].add((V,F),lambda V:hexc('#4a4d60')*(1+.10*noise(V[:,0]*.9,V[:,2]*.9)[:,None]),var=0)
    for i in range(6): road(-75+i*25,-50+i*25,-21,-13.2,'road',25,9)
    road(-X,-75,-21,-13.2,'land4',15,3); road(75,X,-21,-13.2,'land0',15,3); road(13.2,21,-13.2,X,'land2',4,40); road(13.2,21,-X,-23.7,'land6',4,36)
    V,F=grid(60,60,lambda u,v:(-262+524*u,ST-.25,-262+524*v)); F=F if normals(V,F)[0][1]>0 else F[:,::-1]; split((V,F),'#5a6458',far,var=0)
    for z0,z1 in ((-13.2,-9.3),(-23.7,-21)):
        for x0,x1 in ((-X,13.2),(21,X)):
            n=int((x1-x0)/2); 
            for i in range(n): a=x0+(x1-x0)*i/n; b=x0+(x1-x0)*(i+1)/n; c=(a+b)/2; abs(c)<70 and W[far(c,z0)].add(plain(b-a-.03,.34,z1-z0),['#9a95a0','#a59fa8','#908c98'][int(R(i)*3)],M((c,ST+.0,(z0+z1)/2)),var=.03) 
            if True: W['land4' if x0<0 else 'land0'].add(plain(80,.34,z1-z0),'#98939e',M((-110 if x0<0 else 110,ST,(z0+z1)/2)))
    for x0,x1 in ((9.3,13.2),(21,24.5)): [W[far((x0+x1)/2,z)].add(plain(x1-x0,.34,3.97),'#9a95a0',M(((x0+x1)/2,ST,z)),var=.05) for z in np.arange(-7.2,70,4.)]
    for i in range(36): x=-72+i*4.1; (not 12<x<22) and W['road'].add(plain(1.7,.012,.16),'#e9dfb4',M((x,ST+.012,-17.1)),var=0)
    [W['road'].add(plain(.55,.012,7.2),'#dcd6cc',M((9.4+i*0-.0+1.1*i-1.6,ST+.012,-17.1)),var=0) for i in range(4)]
    LP=[(x,-12.9) for x in range(-66,70,12)]+[(x,-21.3) for x in range(-60,70,12)]+[(12.9,z) for z in (4,18,34)]+[(21.3,z) for z in (-4,12,28,-34,-52)]
    for x,z in LP:
        if 12.95<x<21.2 and z<-9: continue
        q=Piece(); q.add(lathe([(.22,0),(.20,.3),(.09,.5),(.07,3.6)],8),'#2c3440'); q.add(lathe([(.13,3.6),(.26,4.05),(.26,4.10)],7),'#ffe0a0',glow=('#ffb95a',7,'#fff2d0',.4),var=0); q.add(lathe([(.34,4.10),(.12,4.36),(0,4.44)],7),'#2c3440'); W[far(x,z)].put(q,M((x,ST+.17,z))); meta['glow'].append([x,ST+3.7,z,2.2]); meta['bulb'].append([x,round(ST+4.03,2),z,1.0])
    # rows of houses along the streets
    def row_(x0,x1,z,ry,seed,h0,h1,d=10,shop=False,fine=False,sides=(0,),opt=0,skip=lambda x:False):
        x=x0;i=seed
        while x<x1-3:
            w=min(6.4+3.4*R(i+2),x1-x); w=w if x1-x-w>4 else x1-x; c=x+w/2; h=h0+(h1-h0)*R(i+5); m=M((c,ST+.15,z),(0,ry,0)) if abs(math.sin(ry))<.5 else M((z,ST+.15,c),(0,ry,0)); q=(c,z) if abs(math.sin(ry))<.5 else (z,c)
            if not skip(c): W[far(*q)].put(house(i,w,h,d,sides,shop,fine and abs(c)<34),m,**(dict(opt=1) if opt and i%opt==0 else {}))
            x+=w; i+=1
    row_(-72,12.2,-28.8,0,3,11,17,shop=True,fine=True); row_(22.6,70,-28.8,0,31,10,16,shop=True,fine=True) # opposite
    row_(-72,-9.6,-4.3,PI,53,10,15,shop=True,fine=True,sides=(0,2)); row_(24.6,72,-4.3,PI,71,10,16,shop=True,fine=True,sides=(0,2)) # our own side
    row_(12.0,60,4.0+0,HP,0,9,9) if False else None
    row_(9,64,3.8,-HP,91,9,14,d=9) if False else None
    for k,(z,ry,h0,h1) in enumerate(((-47,0,13,22),(-64,0,14,24),(-84,0,12,20),(-108,0,10,18),(-136,0,9,16),(27,PI,9,14),(45,PI,10,17),(66,PI,10,18),(92,PI,9,16),(122,PI,9,15))): row_(-128,12.2,z,ry,120+k*40,h0,h1,opt=0 if abs(z)<70 else 3); row_(22.6,128,z,ry,520+k*40,h0,h1,opt=0 if abs(z)<70 else 3)
    # landmarks: the town hall with its clock, a dome
    t=Piece(); t.add(plain(8,34,8),'#cbbba4',M((0,17,0))); [t.add(plain(9,.7,9),'#e4d6bd',M((0,y,0))) for y in (12,24,34)]; t.add(plain(6.6,6,6.6),'#cbbba4',M((0,37,0))); t.add(lathe([(5.4,0),(0,11)],4),'#4f7a72',M((0,40,0),(0,PI/4,0))); t.add(ball(.6,7,5),GOLD,M((0,51.3,0)))
    for s in range(4): m=M((0,0,0),(0,s*HP,0)); t.add(lathe([(2.6,0),(0,0)],22),'#fff3cf',m @ M((0,29,4.06),(HP,0,0)),glow=('#ffe6a8',2.6,'#fff',.1) if False else ('#ffe6a8',2.6,'#ffffff',.2),var=0); t.add(ring(2.6,.22,22,5),GOLD,m @ M((0,29,4.1),(HP,0,0))); [t.add(plain(.22,.5,.05),'#3a2114',m @ M((math.sin(a)*2.1,29+math.cos(a)*2.1,4.12),(0,0,-a)),var=0) for a in np.arange(12)*TAU/12]; t.add(plain(.26,1.7,.05),'#3a2114',m @ M((.55,29.5,4.15),(0,0,-.9)),var=0); t.add(plain(.32,1.2,.05),'#3a2114',m @ M((-.1,29.6,4.15),(0,0,.12)),var=0); [t.add(quad(1.1,3.4,4.05),'#5b6a86',m @ M((x,17.5,0)),glow=('#ffc46a',1.9,'#a9c4d8',.2),var=0) for x in (-2,0,2)]
    W[far(-34,-72)].put(t,M((-34,ST,-73))); d=Piece(); d.add(cyl(9,9,16,16),'#d8c8b0'); d.add(lathe([(9.6,16),(9.4,17),(8.4,18),(8.0,22),(5.6,26),(1.4,28.4),(1.4,31),(0,34)],18),'#5f8a82'); [d.add(quad(1.2,3.2,8.95),'#5b6a86',M((0,0,0),(0,a,0)) @ M((0,11,0)),glow=('#ffc46a',2.0,'#a9c4d8',.2),var=0) for a in np.arange(10)*TAU/10]; W[far(52,-96)].put(d,M((52,ST,-97)))
    # trees, a news stand, a letter box, benches, café tables, a parked van
    from village import tree
    for i,(x,z) in enumerate([(-54,-22.6),(-30,-22.6),(-18,-22.6),(-42,-11.6),(-24,-11.6),(30,-11.6),(44,-22.6),(56,-11.6)]): W[far(x,z)].add(cyl(.9,.9,.4,10),'#7a7078',M((x,ST+.17,z))); W[far(x,z)].put(tree(i,1.25,1,i%4),M((x,ST+.4,z),(0,i,0)))
    for i in range(26): x,z=-60+R(i)*70,11+R(i+9)*9; W[far(x,z)].put(tree(i,1.3+.5*R(i),2,1+i%4),M((x,ST,z),(0,i,0)))
    n=Piece(); n.add(box(2.6,2.4,1.5,.06),'#2f6472',M((0,1.2,0))); n.add(plain(2.2,1.1,.04),'#ffdc9a',M((0,1.55,.77)),glow=('#ffc878',2.4,'#cfe0ea',.25),var=0); [n.add(plain(.42,.52,.03),['#f3ead6','#ffe9a8','#e98a8a'][i%3],M((-.9+i*.46,.62,.80)),var=0) for i in range(5)]; n.add(lathe([(2.1,0),(1.6,.5),(0,1.0)],8),'#8f2a38',M((0,2.4,0),(0,PI/8,0),(1,1,.7))); W[far(-6.5,-22)].put(n,M((-7.5,ST+.17,-22.8)))
    b=Piece(); b.add(cyl(.34,.34,1.35,14),'#b8303a'); b.add(lathe([(.40,1.35),(.38,1.45),(.2,1.58),(0,1.6)],14),'#b8303a'); b.add(box(.34,.06,.05,.01),'#1d1214',M((0,1.12,.33))); W[far(4.6,-12)].put(b,M((5.2,ST+.17,-12.5),(0,PI,0)))
    for x in (-22,-19.4): c=Piece(); c.add(lathe([(.30,0),(.05,.05),(.05,.95),(.55,.98),(.55,1.03),(0,1.03)],12),'#e9e2d2'); c.add(lathe([(1.5,2.1),(.1,2.8),(0,2.82)],8),'#b8483c' if x<-20 else '#f3ead6'); c.add(tube([(0,1,0),(0,2.8,0)],.04,5),TRIM); [c.add(box(.5,.9,.5,.05),'#7b4c30',M((k*.95,.45,0))) for k in (1,-1)]; W[far(x,-22.4)].put(c,M((x,ST+.17,-22.6)))
def ourhouse(meta): # brick, the great window, shop below, a roof with chimneys
    br='#8f5a4c'; T='#e4d6bd'; q=Piece(); O=A+.62; ZF=-O
    m=M((0,0,0),(0,PI,0)) # the front looks to -z
    def face(s,holes): # one side of the house in one sheet, its openings left out
        mm=M((0,0,0),(0,[PI,HP,0,-HP][s],0)); xs=sorted({-O,O,*np.linspace(-O,O,17).round(3),*[v for h in holes for v in h[:2]]}); ys=sorted({ST,H+.6,*np.arange(ST,H+.6,1.15).round(3),*[v for h in holes for v in h[2:]]}); nx=len(xs); V=np.array([(x,y,O) for y in ys for x in xs],float); F=[]
        for a in range(len(ys)-1):
            for b in range(nx-1):
                cx,cy=(xs[b]+xs[b+1])/2,(ys[a]+ys[a+1])/2; k=a*nx+b
                if not any(p<cx<q_ and u<cy<v for p,q_,u,v in holes): F+=[(k,k+1,k+nx+1),(k,k+nx+1,k+nx)]
        q.add((V,np.array(F)),br,mm,var=0)
        for k in range(150 if s==0 else 60): # bricks of other tones, in pairs
            x,y=(R(k*3+s)-.5)*2*(O-.8),ST+.6+R(k*7+s*2)*(H-ST-.6); y=round(y/.24)*.24
            if min(abs(x-v) for v in xs)<.32 and min(abs(y-v) for v in ys)<.30 or k%2 and min(abs(x+.27-v) for v in xs)<.32 and min(abs(y+.24-v) for v in ys)<.16: continue # a brick never hides a corner of the sheet, or the light of it would be lost
            if any(a-.5<x<b+.5 and lo-.3<y<hi+.3 for a,b,lo,hi in holes) or (s==0 and y<ST+5.2) or abs(y+.35)<.4: continue
            c=['#a5685a','#7a4a40','#9c6a5e','#80504a'][k%4]; [q.add(quad(.50,.18,O+.012),c,mm @ M((x+e*.27,y+(e>0)*.24,0)),opt=k%2,var=0) for e in (-1,1)[:1+k%2]]
        [q.add(plain(2*O+.5,.34,.5),T,mm @ M((0,y,O+.02))) for y in (-.35,H+.55)]; [q.add(box(.7,H-ST+.4,.24,.05),T,mm @ M((k*(O-.3),(H+ST)/2+.1,O+.05))) for k in (1,-1)]
    # holes in the walls as they lie seen from outside: x runs the other way
    face(0,[(-b,-a,WY0,WY1) for a,b in HOLES[0]]); face(2,[(-b,-a,WY0,WY1) for a,b in HOLES[2]]+[(DX-1.2,DX+1.2,-.1,5.2)]); face(3,[(-b,-a,WY0,WY1) for a,b in HOLES[3]]); face(1,[])
    # other windows of the front, the door with its sign, a shop window
    def win_(x,y,w=1.5,h=2.4,on=2.0): q.add(quad(w,h,O+.04),'#4a5a78',m @ M((x,y,0)),glow=('#ffc46a',on,'#a9c8de',.22),var=0); [q.add(box(.14,h+.3,.16,.03),T,m @ M((x+k*w/2,y,O+.08))) for k in (1,-1)]; [q.add(box(w+.4,.18,.24,.03),T,m @ M((x,y+k*h/2,O+.1))) for k in (1,-1)]; q.add(plain(.06,h,.06),T,m @ M((x,y,O+.08))); q.add(plain(w,.06,.06),T,m @ M((x,y+.2,O+.08)))
    for x in (-6.4,6.4): win_(x,4.2,1.7,2.8,.12 if x>0 else 1.8)
    q.add(quad(6.4,2.9,O+.05),'#ffdc9a',m @ M((3.9,ST+2.3,0)),glow=('#ffc878',2.4,'#cfe0ea',.25),var=0); [q.add(box(.2,3.3,.26,.04),'#274060',m @ M((3.9+x,ST+2.3,O+.12))) for x in (-3.3,-1.1,1.1,3.3)]; q.add(box(7.0,.8,.34,.05),'#274060',m @ M((3.9,ST+4.35,O+.16))); q.add(box(7.0,.7,.3,.05),'#274060',m @ M((3.9,ST+.5,O+.12))); books(q,1.0,6.8,ST+.9,O+.3 if False else 0,.9,5,m @ M((0,0,O+.10)),.1)
    q.add(box(2.2,4.4,.2,.05),'#8f2a38',m @ M((-3.6,ST+2.5,O+.06))); [q.add(box(1.5,1.2,.1,.04),'#a03444',m @ M((-3.6,ST+1.4+k*1.9,O+.18))) for k in (0,1)]; q.add(ball(.1,7,5),GOLD,m @ M((-2.8,ST+2.4,O+.24))); [q.add(box(.3,4.8,.4,.05),T,m @ M((-3.6+k*1.3,ST+2.6,O+.1))) for k in (1,-1)]; q.add(box(3.4,.4,.7,.06),T,m @ M((-3.6,ST+5.0,O+.2))); [q.add(box(3.2-.3*i,.24,.5,.04),'#b9ada6',m @ M((-3.6,ST+.25+.0+.2*i,O+.85-.35*i))) for i in range(3)]
    sg=Piece(); sg.add(cyl(1.25,1.25,.18,26),GOLD,M((0,0,-.09),(HP,0,0))); sg.add(cyl(1.10,1.10,.22,26),'#1f3a4a',M((0,0,-.11),(HP,0,0))); [sg.add(ring(.46,.10,22,6),'#f0c75a',M((-.18,.18,e*.14),(HP,0,0))) for e in (1,-1)]; [sg.add(lathe([(.42,0),(0,0)],18),'#dff2ff',M((-.18,.18,e*.13),(e*HP,0,0)),glow=('#bfe4ff',1.4,'#dff2ff',.2),var=0) for e in (1,-1)]; [sg.add(tube([(.16,-.16,e*.14),(.66,-.66,e*.14)],.10,7),'#f0c75a') for e in (1,-1)]; q.put(sg,M((0+.0,-.0+ST+6.0,ZF-1.9),(0,HP,0))); q.add(tube([(0,ST+7.35,ZF),(0,ST+7.35,ZF-3.3)],.07,6),'#2c3440'); [q.add(tube([(0,ST+7.35,ZF-1.9+e*.7),(0,ST+7.0,ZF-1.9+e*.7)],.03,4),'#2c3440') for e in (1,-1)]; meta['glow'].append([0,ST+6.6,ZF-3.0,.8])
    # roof: a slope all round, dormers, chimneys
    h=H+.7; e=2.6; V=[(-O-.3,h,-O-.3),(O+.3,h,-O-.3),(O+.3,h,O+.3),(-O-.3,h,O+.3),(-O+e,h+4.6,-O+e),(O-e,h+4.6,-O+e),(O-e,h+4.6,O-e),(-O+e,h+4.6,O-e)]; VV=np.array(V,float); [q.add((lambda g_:(g_[0],g_[1] if normals(*g_)[0][1]>0 else g_[1][:,::-1]))(grid(10,6,lambda u,v,a=a,b=b,c=c,d=d:((VV[a]*(1-u)+VV[b]*u)*(1-v)+(VV[d]*(1-u)+VV[c]*u)*v))),['#59607a','#525972'][k%2],var=.05) for k,(a,b,c,d) in enumerate(((3,2,6,7),(2,1,5,6),(1,0,4,5),(0,3,7,4),(7,6,5,4)))]; [q.add(tube([V[a],V[b]],.14,5),'#6b7088') for a,b in ((0,4),(1,5),(2,6),(3,7),(4,5),(5,6),(6,7),(7,4))]
    for x in (-4.6,0,4.6): d=Piece(); d.add(plain(2.2,2.6,2.4),T,M((0,1.3,0))); d.add(quad(1.4,1.7,1.22),'#4a5a78',M((0,1.3,0)),glow=('#ffc46a',.1 if x==0 else 2.0,'#a9c8de',.22),var=0); d.add(([(-1.4,2.5,1.4),(1.4,2.5,1.4),(0,3.7,1.4),(-1.4,2.5,-1.4),(1.4,2.5,-1.4),(0,3.7,-1.4)],[(0,1,2),(1,4,5),(1,5,2),(3,0,2),(3,2,5)]),'#4f5468'); q.put(d,M((x,h+.6,-O+1.1),(0,PI,0)))
    for x,z in ((O-1.8,1.2),(-6,3.5)): q.add(box(1.7,6.4,1.7,.08),'#7d5648',M((x,h+3.6,z))); q.add(box(2.0,.3,2.0,.05),T,M((x,h+6.8,z))); [q.add(cyl(.24,.20,.7,8),'#a8644c',M((x+k*.45,h+6.9,z))) for k in (1,-1)]; meta['chim'].append([x,h+7.8,z])
    W['skin'].put(q)
def layout():
    meta=dict(glow=[],bulb=[],chim=[]); 
    for i in range(17):
        z0=-A+i*2*A/17; w=2*A/17; cuts=[-A]+sorted(-A+2*A*R(i*5+k) for k in range(2))+[A]
        for a,b in zip(cuts,cuts[1:]):
            if b-a>.3: n=max(2,int((b-a)/.8)); V,F=grid(n,1,lambda u,v:(a+.01+(b-a-.02)*u,0,z0+.01+(w-.02)*v)); split((V,F[:,::-1]),['#7a4a2c','#6e4226','#875434'][int(R(i*3+a)*3)],var=.04)
    split((lambda q:(q[0],q[1][:,::-1]))(grid(12,12,lambda u,v:(-A+2*A*u,-.02,-A+2*A*v))),'#2a1710',var=0)
    RUG=((5.20,GOLD),(5.05,'#7d2230'),(4.62,GOLD),(4.52,'#8f2a38'),(3.70,GOLD),(3.60,'#6d1c2a'),(0,''))
    for i,((r1,c),(r0,_)) in enumerate(zip(RUG,RUG[1:])): n=max(1,int((r1-r0)/.45)); V,F=grid(n,64,lambda u,v:((r0+(r1-r0)*u)*math.cos(v*TAU),.030,(r0+(r1-r0)*u)*math.sin(v*TAU))); split((V,F[:,::-1]),c,var=0)
    for k in range(28): a=k/28*TAU; T=M((math.cos(a)*4.12,.036,math.sin(a)*4.12),(0,-a+HP,0)); q=.24 if k%2 else .15; W[gnd(math.cos(a),math.sin(a))].add((np.array([(-q,0,0),(0,0,q*1.3),(q,0,0),(0,0,-q*1.3)]),[(0,1,2),(0,2,3)]),GOLD,T,var=0)
    walls(); [window(s,a,b) for s in HOLES for a,b in HOLES[s]]; ceiling()
    put(3,-.4,Piece([(V @ np.eye(3)+[-.4-0,4.35,.10],F,c,o) for V,F,c,o in board()])); f=fire_(); W[near(A,1.2)].put(f,M((A-.05,0,1.2),(0,-HP,0))); meta['fire']=[A-.80,.34,1.2]; meta['glow']+=[[A-1.7,.75,1.2,1.0]]
    F_=lambda p,x,z,ry=0,k=1.,y=0.:W[near(x,z)].put(p,M((x,y,z),(0,ry,0),k))
    F_(clock(),-5.7,-A+.02); meta['clock']=[-5.7,4.35,-A+.70]; F_(gramophone(),5.35,-A+1.0,-.25); meta['disc']=[5.35,1.755,-A+1.1]
    F_(shelf_(23,3.4),A-.35,-4.9,-HP); F_(shelf_(97,2.6),A-.35,6.7,-HP)
    F_(door(),DX,A-.05,PI); hall(); F_(stand(),1.6,7.7,.6); F_(desk(),-5.9,6.5,PI-.0) if False else F_(desk(),-6.4,6.0,HP+.0)
    ac=Piece([(V*[.52,1,1],F,c,o) for V,F,c,o in sofa()]); ac=Piece([(V,F,{'#41705c':'#6b3a2a','#4d7f69':'#7d4632','#558a73':'#8a5038'}.get(c,c) if isinstance(c,str) else c,o) for V,F,c,o in ac]); F_(ac,7.55,4.0,-HP-.15)
    c=Piece(); c.add(box(1.1,2.5,1.2,.05),'#4b5a52',M((0,1.25,0))); [(c.add(box(.94,.70,.06,.03),'#5b6d63',M((0,.48+i*.78,.62))),c.add(box(.34,.06,.07,.02),GOLD,M((0,.60+i*.78,.67)))) for i in range(3)]; [c.add(box(.8-.1*i,.09,.6,.02),['#e8d9b0','#c9b48a'][i%2],M((0,2.56+i*.09,0),(0,.15*i,0))) for i in range(4)]; F_(c,-A+.72,2.9,HP)
    gb=Piece(); [gb.add(tube([(math.cos(a)*.52,0,math.sin(a)*.52),(math.cos(a)*.16,.85,math.sin(a)*.16)],.045,6,.035),WOOD2) for a in np.arange(3)*2.1]; gb.add(ring(.70,.035,26,5),GOLD,M((0,1.45,0),(HP,0,.4))); gb.add(ball(.60,22,15),lambda V:(lambda k:np.where(k[:,None]>.15,hexc('#7fa35a'),hexc('#3f86b0')))(noise((V[:,0]+3)*1.7,(V[:,2]+V[:,1]*1.3)*1.7)),M((0,1.45,0))); F_(gb,2.9,-7.4) if False else F_(gb,-3.7,-7.35)
    for s,x,y,w,h,c,c2 in ((2,.2,4.4,1.3,1.7,'#a88f7a','#4a382c'),(1,-1.9,4.2,1.2,1.5,'#7f95a8','#3f5a4a')): 
        if w: p=Piece(); lodgepic(p,x,y,w,h,c,c2); put(s,x,p)
    ourhouse(meta); street(meta)
    mountains(W,((250,52,110,'#5f7f7a','#8fa6b4',60),(318,96,120,'#7c86ac','#a5b0cc',52)),base=ST-3)
    rd=lambda z,x0,x1:[c for x in np.linspace(x0,x1,11) for c in (round(float(x),2),ST+.17,z)]; meta['roads']=[[DX,0,A+.3,DX,0,A+1.2,DX,0,A+2.4,DX+.5,0,A+3.2],rd(-11.4,4,64),rd(-11.4,-4,-64),rd(-22.4,4,64),rd(-22.4,-4,-64)]; return meta
def shine(res): # rain on the road: it shows a little of what stands behind it
    old={n:res[n]['road'].copy() for n in (0,1)}; W.data['water']=W.data['road']; 
    mirror(W,res,'water',(0,2,16),('#5a4a86','#1c2450','#ffe6c0','#9ccaf0')); del W.data['water']
    for n in (0,1): m=res[n].pop('water'); k=.20 if n else .08; res[n]['road']=old[n]*(1-k*.5)+m*k*.9
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; meta=layout()
    cfg=dict(lamp=('#ffb35c',230),night=dict(sky=('#7a6aa6','#232c68',1.0),sun=((-4,8,-9),'#a9bcff',1.9,.06),up=.2,extra=[('POINT',(0,5.4,0),'#ffc98a',380,1.0)]+[('POINT',(x,4.2,z),'#ffc080',110,1.2) for x in (-5.2,5.2) for z in (-4.6,4.6)]+[('POINT',(-2.4,3.4,A+2.4),'#ffc080',120,.5)]),day=dict(sky=('#ffe9cc','#9ccaf0',1.15),sun=((-7,10,-9),'#ffe9c4',4.0,.03),up=.2,lamps=.12,extra=[('POINT',(0,5.4,0),'#fff0dc',520,1.4)]+[('POINT',(x,4.2,z),'#fff0dc',190,1.4) for x in (-5.2,5.2) for z in (-4.6,4.6)]+[('POINT',(-2.4,3.4,A+2.4),'#fff0dc',160,.6)]))
    finish(out,'study',W,meta,cfg,smp,after=shine)
