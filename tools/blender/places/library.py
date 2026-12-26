"""library.py OUTDIR [samples] : the old library, two floors of books under a painted dome, in its park above a lake, with the town before its doors. y=0 is the floor of the hall.
One world: the great window looks out on the garden and the lake, and from outside one looks in on the table itself."""
from land import *
from study import house
W=World(); A,H,G2=8.6,11.5,5.25; OUT=-1.1; WD,WD2,GOLD='#6b4128','#4d2c1b','#c99a4a'; ST_,ST2,ST3='#c9bda6','#b0a28a','#ded3be'; R5=5.2
LEAF[:]=['#c98a3c','#b8642e','#d0a044','#8f9442','#a85030','#6a8f46']
def lake(x,z): return (np.asarray(x,float)/62)**2+((np.asarray(z,float)+74)/31)**2
def ground(x,z):
    x,z=np.asarray(x,float),np.asarray(z,float); r=np.hypot(x,z); far_=smooth(58,120,r); l=lake(x,z); h=1.2*noise(x/13,z/13)*smooth(26,44,r)*(z<8)+far_*(6*noise(x/50+1,z/50)+8); dip=smooth(1.5,.85,l); h=h*(1-smooth(2.6,1.2,l))-3.2*dip-2.2*smooth(-14,-38,z)*(1-dip)*smooth(4,1.4,l); return OUT+h
RC=[curve(p) for p in ([(12,21),(24,22),(40,21),(60,18),(90,10)],[(-12,21),(-24,22),(-40,21),(-60,18),(-90,10)],[(0,34),(0,50),(1,66),(-2,90),(3,120)],[(13,-16),(24,-26),(44,-30),(66,-44)],[(-13,-16),(-24,-26),(-46,-30),(-70,-46)])]; RP=np.concatenate(RC)
def offroad(x,z): return np.min(np.hypot(RP[:,0]-x,RP[:,1]-z))
gnd,near,far=sectors(mid_r=52); g=lambda x,z:float(ground(x,z))
def split(vf,col,by=gnd,**o):
    V,F=np.asarray(vf[0],float),np.asarray(vf[1],int); c=V[F].mean(1); nm=np.array([by(a,b) for a,_,b in c]); [W[q].add((V,F[nm==q]),col,**o) for q in sorted(set(nm))]
def wm(s): return M((0,0,0),(0,[0,-HP,PI,HP][s],0)) @ M((0,0,-A)) # a wall's own space: x along it, z into the room. 0 back, 1 right, 2 front, 3 left
def put(s,x,p,part=None): m=wm(s); c=m @ np.array([x,0,1,1]); W[part or near(c[0],c[2])].put(p,m)
def face_(V,F,n): V=np.asarray(V,float); F=np.asarray(F); return V,(F if normals(V,F)[0]@np.array(n,float)>0 else F[:,::-1])
BK=['#a8432f','#2f5d6b','#c9973f','#4d6b46','#5d4270','#d8c9a4','#7a3b2a','#3f6fa0','#8f2a38','#b8a888']
def row(p,x0,x1,y,z,h,seed): # a row of books, their backs to z: only what can be seen
    x=x0;i=0
    while x<x1-.07:
        w=.085+.085*R(seed+i); k=h*(.68+.30*R(seed+i*3)); w=min(w,x1-x); d=.05*R(seed+i*2); c=BK[int(R(seed+i*7)*10)]; a,b=x+.004,x+w-.004; lean=.10 if R(seed+i*5)>.94 and x+w<x1-.2 else 0
        p.add(([(a,y,z-d),(b,y,z-d),(b+lean,y+k,z-d),(a+lean,y+k,z-d),(b+lean,y+k,z-.34),(a+lean,y+k,z-.34)],[(0,1,2),(0,2,3)]+[(3,2,4),(3,4,5)]),c,var=.05)
        if R(seed+i*9)>.5: q=y+k*(.72 if i%2 else .25); p.add(quad(w*.9,k*.09,z-d+.004),'#e8c871',M(((a+b)/2+lean*(q-y)/k,q,0)),opt=1,var=0)
        x+=w+lean; i+=1
        if R(seed+i*11)>.93: x+=.18
def case(p,x,w,y0,rows,rh,seed,m=None):
    t=rows*rh+.42; p.add(quad(w,t,.05),'#2e1a11',M((x,y0+t/2,0))); 
    for k in (1,-1): p.add(plain(.15,t,.60),WD,M((x+k*w/2,y0+t/2,.31)))
    p.add(plain(w,.30,.56),WD2,M((x,y0+.15,.30))); p.add(box(w+.10,.20,.76,.04),'#7d4d30',M((x,y0+t+.05,.34)))
    for r in range(rows): p.add(plain(w-.15,.07,.50),WD,M((x,y0+.32+r*rh,.30))); row(p,x-w/2+.10,x+w/2-.09,y0+.355+r*rh,.50,.76,seed+r*37)
NB=10; BW=2*A/NB; SECRET=(1,3); PASS=((1,9),(3,0)) # the case that is a door; the ways out of the gallery
def passage(p,x,Y): # out into the wings, below and on the gallery
    b=.62; h=3.1; p.add(face_(*grid(2,4,lambda u,v:(x-b+2*b*u,Y+h*v,-2.6)),(0,0,1)),'#c99a5a'); [p.add(face_(*grid(3,4,lambda u,v:(x+k*b,Y+h*v,-2.6+3.2*u)),(-k,0,0)),'#a87a4a') for k in (1,-1)]; p.add(face_(*grid(2,3,lambda u,v:(x-b+2*b*u,Y+h,-2.6+3.2*v)),(0,-1,0)),'#8a6a4c'); p.add(face_(*grid(2,3,lambda u,v:(x-b+2*b*u,Y+.012,-2.6+3.2*v)),(0,1,0)),'#7d2230'); [p.add(box(.26,h+.1,.7,.05),WD,M((x+k*(b+.12),Y+h/2,.32))) for k in (1,-1)]; p.add(box(BW,.9,.7,.05),WD,M((x,Y+h+.45,.32))); p.add(ball(.12,8,6),'#ffd98a',M((x,Y+2.6,-2.2)),glow=('#ffc060',6,'#ffd98a',1.0),var=0)
def walls():
    for s in range(4):
        for i in range(NB):
            x=-A+(i+.5)*BW; p=Piece()
            if (s,i) in PASS: passage(p,x,0); p.add(plain(BW,1.2,.62),WD,M((x,4.5,.30)))
            elif not (s in (0,2) and abs(x)<1.8) and (s,i)!=SECRET: case(p,x,BW,0,5,.94,s*1000+i*61)
            elif s==2: p.add(plain(BW,.9,.7),WD,M((x,5.0,.30)))
            if (s,i)==SECRET: # a little passage, a lamp in it
                b=BW/2-.08; p.add(face_(*grid(3,5,lambda u,v:(x-b+2*b*u,5.1*v,-1.6)),(0,0,1)),'#7a5a44'); [p.add(face_(*grid(3,5,lambda u,v:(x+k*b,5.1*v,-1.6+1.7*u)),(-k,0,0)),'#6a4c3a') for k in (1,-1)]; p.add(face_(*grid(2,2,lambda u,v:(x-b+2*b*u,5.05,-1.6+1.7*v)),(0,-1,0)),'#5a4030'); p.add(face_(*grid(2,2,lambda u,v:(x-b+2*b*u,.012,-1.6+1.7*v)),(0,1,0)),'#8a6a4c'); p.add(ball(.12,8,6),'#ffd98a',M((x+.3,3.3,-1.45)),glow=('#ffc060',7,'#ffd98a',1.2),var=0); [p.add(plain(.15,5.2,.62),WD,M((x+k*BW/2,2.6,.31))) for k in (1,-1)]; p.add(box(BW+.1,.20,.76,.04),'#7d4d30',M((x,5.17,.34)))
            if s==0 and abs(x)<1.8: pass
            elif (s,i) in PASS:
                passage(p,x,G2)
            else: case(p,x,BW,G2+.10,4,.94,s*1000+i*61+500)
            p.add(face_(*grid(3,3,lambda u,v:(x-BW/2+BW*u,9.86+(H-.44-9.86)*v,.10)),(0,0,1)),'#6d8a80',var=0); p.add(box(BW,.16,.20,.04),GOLD,M((x,9.72,.12))); p.add(box(BW,.44,.46,.08),'#e2d5ba',M((x,H-.20,.22))); (s==0 and abs(x)<1.8) or [p.add(ring(.30,.035,16,4),GOLD,M((x,10.42,.11),(HP,0,0)))]; put(s,x,p)
            q=Piece(); rl=Piece() if s==2 else q # the gallery: boards, a turned rail, posts, lamps; on the camera's side the rail can be put away
            q.add(plain(BW,.14,1.60),'#7b4c30',M((x,G2-.07,.80))); q.add(box(BW+.02,.26,.14,.03),WD2,M((x,G2-.06,1.60))); q.add(plain(BW,.03,.62),'#8f2a38',M((x,G2+.012,1.08))); e=min(1,(A-1.6-abs(x))/BW+.5) if abs(x)>A-1.6-BW/2 else 1
            for j in range(6):
                xx=x-BW/2+(j+.5)*BW/6
                if abs(xx)<A-1.62: q.add(lathe([(.045,0),(.05,.05),(.026,.14),(.05,.40),(.03,.60),(.036,.94)],6),'#8a5636' if j%6 else GOLD,M((xx,G2,1.58))) if False else (rl.add(lathe([(.045,0),(.026,.14),(.050,.42),(.034,.94)],6),'#8a5636',M((xx,G2,1.58)),opt=1),rl.add(plain(.06,.94,.06),'#8a5636',M((xx,G2+.47,1.58)),opt=1,lo=1))
            w=BW if abs(x)<A-1.6-BW/2 else max(0,A-1.6-(abs(x)-BW/2)); w>0 and rl.add(box(w+.02,.10,.17,.03),'#9a6440',M((np.sign(x)*(abs(x)-BW/2+w/2),G2+.98,1.58))); put(s,x,q); rl is q or put(s,x,rl,'rail')
        for x in (-6.98,-2.05,2.05,6.98):
            q=Piece(); q.add(lathe([(.20,0),(.20,.24),(.12,.32),(.10,2.4),(.12,G2-.62),(.21,G2-.44),(.21,G2-.18)],10),WD); q.add(ring(.125,.022,12,4),GOLD,M((0,G2-.66,0)))
            if abs(x)<3 or s%2: q.add(tube([(0,3.0,.10),(0,3.05,.30),(0,3.22,.34)],.025,5),GOLD); q.add(ball(1,9,7),'#ffe3a0',M((0,3.40,.34),(0,0,0),(.12,.17,.12)),glow=('#ffc060',6,'#fff0cc',.4),var=0); c=wm(s)@np.array([x,3.40,1.92,1]); BULB.append([round(float(v),2) for v in c[:3]]+[.8]); GLOW.append([float(c[0]),3.5,float(c[2]),.5])
            put(s,x,Piece([(V+[x,0,1.52],F,c_,o) for V,F,c_,o in q]))
BULB=[];GLOW=[]
def bigwindow(): # stone round it, a border of coloured glass, and the garden seen through the middle
    p=Piece(); r,y0,yc=1.44,1.75,8.35; n=18; arc=[(math.cos(a)*r,yc+math.sin(a)*r) for a in np.linspace(0,PI,n+1)]; X=BW
    P=[(X,y0),(X,yc)]+[(X*max(-1,min(1,math.cos(a)*1.5)),yc+min(1.0,math.sin(a)*1.9)*(9.55-yc)) for a in np.linspace(0,PI,n+1)]+[(-X,yc),(-X,y0)]; I=[(r,y0),(r,yc)]+arc+[(-r,yc),(-r,y0)]
    for (a,b),(c,d) in zip(zip(P,P[1:]),zip(I,I[1:])): p.add(face_([(a[0],a[1],.02),(b[0],b[1],.02),(d[0],d[1],.02),(c[0],c[1],.02)],[(0,1,2),(0,2,3)],(0,0,1)),'#a5947c') if abs(a[0]-b[0])+abs(a[1]-b[1])>1e-6 or abs(c[0]-d[0])+abs(c[1]-d[1])>1e-6 else 0
    p.add(plain(2*X,y0,.3),WD,M((0,y0/2,.05))); p.add(box(1.5,1.1,.08,.04),'#7d4d30',M((-.84,.86,.24))); p.add(box(1.5,1.1,.08,.04),'#7d4d30',M((.84,.86,.24)))
    for i in range(13): a=(i+.5)/13*PI; p.add(box(.36,.36,.80,.05),['#c4b59c','#b0a088'][i%2],M((math.cos(a)*(r+.14),yc+math.sin(a)*(r+.14),-.15),(0,0,a)))
    for k in (1,-1): [p.add(box(.34,.80,.80,.05),['#c4b59c','#b0a088'][i%2],M((k*(r+.14),y0+.42+i*.82,-.15))) for i in range(8)]
    p.add(box(3.7,.24,1.1,.05),'#c4b59c',M((0,y0,-.05))); L='#2c2230'; z=-.30
    for x in (-.94,-.31,.31,.94): p.add(plain(.055,yc-y0+.4,.09),L,M((x,(yc+y0)/2+.2,z)))
    for i in range(8): p.add(plain(2*r,.05,.09),L,M((0,y0+.12+i*.93,z)))
    cols=['#c83c46','#e6aa3c','#328278','#465abe']; gl={'#c83c46':'#ff5a5a','#e6aa3c':'#ffc850','#328278':'#46c8aa','#465abe':'#6e8cff'}
    for k in (1,-1): [p.add(quad(.46,.86,z),cols[(i+(k>0))%4],M((k*1.19,y0+.12+(i+.5)*.93,0)),glow=(gl[cols[(i+(k>0))%4]],.9,gl[cols[(i+(k>0))%4]],1.0),var=0) for i in range(7)]
    for i in range(12): a,b=i/12*TAU,(i+1)/12*TAU; c=cols[i%4]; p.add(face_([(math.cos(a)*.42,yc+math.sin(a)*.42,z),(math.cos(b)*.42,yc+math.sin(b)*.42,z),(math.cos(b)*1.34,yc+math.sin(b)*1.34,z),(math.cos((a+b)/2)*1.42,yc+math.sin((a+b)/2)*1.42,z),(math.cos(a)*1.34,yc+math.sin(a)*1.34,z)],[(0,1,2),(0,2,3),(0,3,4)],(0,0,1)),c,glow=(gl[c],1.0,gl[c],1.1),var=0); p.add(plain(.045,1.0,.08),L,M((math.cos(a)*.92,yc+math.sin(a)*.92,z+.01),(0,0,a-HP)))
    p.add(lathe([(.42,0),(0,0)],18),'#fff0c8',M((0,yc,z),(HP,0,0)),glow=('#ffe6a8',1.4,'#fff6dc',1.2),var=0); p.add(ring(.43,.04,20,4),L,M((0,yc,z),(HP,0,0))); p.add(ring(1.40,.05,28,4),L,M((0,yc,z),(HP,0,0))); put(0,0,p)
def dome(): # the ceiling with its round opening, and the painted sky above it
    n=48; 
    f=lambda q:(lambda m:np.array([math.cos(q)*m,H,math.sin(q)*m]))(A/max(abs(math.cos(q)),abs(math.sin(q)))); I=lambda q:np.array([math.cos(q)*R5,H,math.sin(q)*R5])
    split((lambda g_:(g_[0],g_[1] if normals(*g_)[0][1]<0 else g_[1][:,::-1]))(grid(96,5,lambda u,v:f(u*TAU)*(1-v)+I(u*TAU)*v)),'#e2d5ba',near,var=0)
    for i in range(24): a=(i+.5)/24*TAU; P0,P1=I(a),f(a); W[near(P0[0],P0[2])].add(tube([(P0[0],H-.02,P0[2]),(P1[0]*.97,H-.02,P1[2]*.97)],.045,4,caps=False),GOLD,var=0)
    q=Piece(); q.add(ring(R5,.16,64,7),GOLD,M((0,H+.02,0))); V,F=grid(40,3,lambda u,v:(math.cos(u*TAU)*R5,H+1.9*v,math.sin(u*TAU)*R5)); c=V[F].mean(1); inn=normals(V,F)[0]@(-c[0]*[1,0,1])>0; q.add((V,F if inn else F[:,::-1]),'#cdbf9f',var=0); q.add(ring(R5-.04,.12,56,6),'#e2d5ba',M((0,H+1.95,0)))
    V,F=grid(40,9,lambda u,v:(math.cos(u*TAU)*math.cos(v*HP)*R5,H+2.0+4.4*math.sin(v*HP),math.sin(u*TAU)*math.cos(v*HP)*R5)); c=V[F].mean(1); inn=normals(V,F)[0]@(np.array([0,H,0])-c[0])>0; q.add((V,F if inn else F[:,::-1]),lambda V:(lambda k:hexc('#3a5a9a')*(1-k)+hexc('#152456')*k)(smooth(H+2,H+6,V[:,1])[:,None]),glow=('#2a3a80',.10,'#3a5a9a',.12),var=0)
    for k in range(70): # stars, larger ones where they make figures
        a,v=R(k)*TAU,.12+.8*R(k+50); s=.05+.09*R(k+9)**3; r=math.cos(v*HP)*R5*.985; P=np.array([math.cos(a)*r,H+2+4.4*math.sin(v*HP)*.985,math.sin(a)*r]); N=np.array([0,H,0])-P; N/=np.linalg.norm(N); t=np.cross(N,[0,1,0]); t/=np.linalg.norm(t); b_=np.cross(N,t); pts=[P+(t*math.cos(j*PI/4)+b_*math.sin(j*PI/4))*(s if j%2==0 else s*.4) for j in range(8)]; q.add(face_(pts,[(0,j,j+1) for j in range(1,7)],N),'#ffe9b0',glow=('#ffe08a',1.8,'#ffe9b0',1.2),var=0)
    for k in range(12): a=k/12*TAU; q.add(tube([(math.cos(a)*math.cos(v*HP)*R5*.99,H+2+4.4*math.sin(v*HP)*.99,math.sin(a)*math.cos(v*HP)*R5*.99) for v in np.linspace(0,.96,8)],.045,4),GOLD,var=0)
    q.add(lathe([(.42,0),(.30,-.12),(.12,-.2),(.06,-.9)],14),GOLD,M((0,H+6.3,0))); W['cupola'].put(q)
def furniture(meta):
    F_=lambda p,x,z,ry=0,k=1.,y=0.:W[near(x,z)].put(p,M((x,y,z),(0,ry,0),k))
    d=Piece(); d.add(box(2.3,.11,1.15,.03),'#7b4c30',M((0,1.45,0))); d.add(plain(1.9,.015,.85),'#2f6660',M((0,1.512,0))); [d.add(lathe([(.05,0),(.07,.3),(.045,.6),(.07,1.0),(.06,1.4)],7),WD2,M((x,0,z))) for x in (1.02,-1.02) for z in (.44,-.44)]; d.add(lathe([(.17,0),(.15,.05),(.035,.08),(.03,.46)],12),GOLD,M((.55,1.51,-.12))); d.add(lathe([(.36,0),(.30,.14),(.12,.22),(0,.23)],16),'#2f7a5a',M((.55,1.92,-.12),(0,0,0),(1.2,1,.8))); d.add(lathe([(.34,.005),(0,.10)][::-1],14),'#fff0c0',M((.55,1.92,-.12),(0,0,0),(1.2,1,.8)),glow=('#ffc870',5,'#fff0cc',.4),var=0)
    y=1.52
    for i in range(4): d.add(box(.58-.03*i,.10,.40,.02),BK[(i*3+8)%10],M((-.62,y+.05,-.05),(0,(R(i+3)-.5)*.7,0))); d.add(plain(.55-.03*i,.07,.41),'#f3ead6',M((-.60,y+.05,-.05),(0,(R(i+3)-.5)*.7,0))); y+=.102
    for k in (1,-1): d.add(plain(.27,.03,.38),'#fbf6e6',M((.06+k*.14,1.545,.20),(0,0,k*.10)),var=0); [d.add(plain(.20,.004,.016),'#8a7a5a',M((.06+k*.14,1.565,.08+j*.05),(0,0,k*.10)),opt=1,var=0) for j in range(5)]
    F_(d,-6.85,2.9,HP); F_(d,6.85,2.9,-HP); meta['glow']+=[[-6.7,2.4,2.4,.7],[6.7,2.4,3.4,.7]]
    ch=Piece(); ch.add(box(.80,.10,.76,.04),'#2f6660',M((0,.92,0))); [ch.add(tube([(x,0,z),(x,.9 if z>0 else 2.0,z)],.045,6),WD) for x in (.33,-.33) for z in (.30,-.30)]; [ch.add(box(.70,.14,.06,.03),WD,M((0,y,-.31))) for y in (1.35,1.65,1.95)]; F_(ch,-6.2,2.7,-HP-.1,.9); F_(ch,6.2,3.1,HP+.1,.9)
    l=Piece(); l.add(lathe([(.48,0),(.46,.10),(.14,.18),(.10,.8),(.14,1.35),(.24,1.5)],12),WD); T=M((0,1.62,0),(.42,0,0)); l.add(box(1.35,.08,.98,.03),'#7d4d30',T); l.add(box(1.24,.05,.84,.02),'#8f2a38',T @ M((0,.06,0))); [l.add(box(.56,.10,.76,.03),'#f6efe0',T @ M((k*.30,.13,0),(0,0,k*.09))) for k in (1,-1)]; [l.add(plain(.40,.005,.022),'#8a7a5a',T @ M((k*.30,.183,(i-2.5)*.10),(0,0,k*.09)),var=0) for k in (1,-1) for i in range(6)]; F_(l,-6.1,-3.6,.95); meta['lectern']=[-6.1,1.62,-3.6,.95]
    gs=Piece(); [gs.add(tube([(math.cos(a)*.60,0,math.sin(a)*.60),(math.cos(a)*.18,.72,math.sin(a)*.18)],.055,6,.04),WD) for a in np.arange(3)*2.1]; gs.add(tube([(math.sin(a)*.92*math.cos(.4)*1-0*a,1.62+math.cos(a)*.92,0) for a in np.linspace(-.2,PI-.2,20)],.04,5),GOLD); gs.add(lathe([(.16,.62),(.20,.70),(.07,.74),(0,.74)],12),GOLD); F_(gs,5.8,-5.7); meta['globe']=[5.8,1.62,-5.7]
    for x,z,n in ((2.65,-7.1,8),(3.35,-7.0,4),(-2.5,-7.25,6),(-7.3,5.3,7),(7.2,-.6,5)):
        p=Piece(); y=0
        for i in range(n): p.add(box(.72-.16*R(i+x),.125,.50,.02),BK[int(R(i*3+x*7+50)*10)],M(((R(i+7)-.5)*.12,y+.065,0),(0,(R(i*5+x)-.5)*.9,0))); y+=.128
        F_(p,x,z)
    # the frame of the front door, a mat, a stand for the day's paper
    p=Piece(); [p.add(box(.30,4.9,.9,.05),WD,M((k*1.52,2.45,-.12))) for k in (1,-1)]; p.add(box(3.6,.36,1.0,.05),'#7d4d30',M((0,4.98,-.12))); p.add(plain(3.1,.03,1.2),'#8a7a60',M((0,.014,-.5))); put(2,0,p)
def leaves_(): # both wings of the door, shut or open, are the game's; here the wall round it, outside
    pass
def building(meta):
    q=Piece(); O=A+.62; y1=H+.9
    def block(x0,x1,z0,z1,y0,y2,c,skip=()): 
        for s,(n,ax,at,a,b) in enumerate((((0,0,-1),0,z0,x0,x1),((1,0,0),2,x1,z0,z1),((0,0,1),0,z1,x0,x1),((-1,0,0),2,x0,z0,z1))):
            if s in skip: continue
            nn=max(2,int((b-a)/2.4)); q.add(face_(*grid(nn,max(2,int((y2-y0)/2.4)),lambda u,v:((a+(b-a)*u,y0+(y2-y0)*v,at) if ax==0 else (at,y0+(y2-y0)*v,a+(b-a)*u))),n),c,var=.03,low=(y0,y0+4,.88))
    block(-O,O,-O,O,OUT-.6,y1,ST_,(0,2))
    # back: the great window; front: the door
    def holed(z,n,P,I): 
        for (a,b),(c,d) in zip(zip(P,P[1:]),zip(I,I[1:])):
            pts=[(a[0],a[1],z),(b[0],b[1],z),(d[0],d[1],z),(c[0],c[1],z)]; q.add(face_(pts,[(0,1,2),(0,2,3)],n),ST_,var=.02) if np.linalg.norm(np.cross(np.subtract(pts[2],pts[0]),np.subtract(pts[1],pts[3])))>1e-4 else 0
    r,yc=1.72,8.35
    def sheet(z,n,hx,h0,h1): # one face of the hall, a rectangle left open
        xs=sorted({-O,O,-hx,hx,*np.linspace(-O,-hx,8),*np.linspace(hx,O,8)}); ys=sorted({OUT-.6,y1,h0,h1,*np.arange(OUT-.6,y1,1.2)})
        V=np.array([(x,y,z) for y in ys for x in xs]); nx=len(xs); F=[]
        for a in range(len(ys)-1):
            for b in range(nx-1):
                cx,cy=(xs[b]+xs[b+1])/2,(ys[a]+ys[a+1])/2
                if abs(cx)<hx and h0<cy<h1: continue
                k=a*nx+b; F+=[(k,k+1,k+nx),(k+1,k+nx+1,k+nx)]
        q.add(face_(V,np.array(F),n),ST_,var=0,low=(OUT,OUT+4,.88))
    sheet(-O,(0,0,-1),r,1.5,yc+r); sheet(O,(0,0,1),1.5,OUT-.6,4.9)
    for k in (1,-1): # the corners over the arch
        arc=[(k*math.cos(a)*r,yc+math.sin(a)*r,-O) for a in np.linspace(0,HP,8)]; V=[(k*r,yc+r,-O)]+arc; q.add(face_(V,[(0,t,t+1) for t in range(1,8)],(0,0,-1)),ST_,var=0)
    for k in (1,-1): # the stair towers
        t=Piece(); keep=q[:]; q.clear(); a,b=sorted((k*(O-.2),k*(O+3.1))); block(a,b,5.7,9.6,OUT-.6,9.6,ST_,(3,) if k>0 else (1,)); t.append(None) if False else None; body=Piece(q[:]); q.clear(); q.extend(keep); q.put(body)
        cx,cz=(a+b)/2,7.65; q.add(plain(b-a+.5,.36,4.4),ST3,M((cx,9.6,cz))); q.add(plain(b-a+.3,.3,4.2),ST3,M((cx,5.0,cz))); V=[(a-.3,9.75,5.4),(b+.3,9.75,5.4),(b+.3,9.75,9.9),(a-.3,9.75,9.9),(cx,12.6,cz)]; q.add((V,[(3,2,4),(2,1,4),(1,0,4),(0,3,4)]),'#5f7a78'); q.add(ball(.16,7,5),GOLD,M((cx,12.7,cz)))
        for y,h in ((2.6,2.6),(7.2,2.2)):
            for m_ in (M((cx,y,9.64)),M((k*(O+3.14),y,cz),(0,k*HP,0))): q.add(quad(.9,h,0),'#5b6a86',m_,glow=('#ffc46a',2.0,'#a9c4d8',.25),var=0); q.add(plain(.05,h,.05),'#4a3a30',m_ @ M((0,0,.02))); q.add(plain(.9,.05,.05),'#4a3a30',m_ @ M((0,.2,.02))); [q.add(box(1.2,.18,.26,.04),ST3,m_ @ M((0,e*(h/2+.08),.05))) for e in (1,-1)]
    for i in range(13): a=(i+.5)/13*PI; q.add(box(.44,.44,.5,.06),[ST3,ST2][i%2],M((math.cos(a)*(r+.2),yc+math.sin(a)*(r+.2),-O-.06),(0,0,a)))
    for k in (1,-1): [q.add(box(.44,.80,.5,.06),[ST3,ST2][i%2],M((k*(r+.2),1.9+i*.82,-O-.06))) for i in range(8)]
    q.add(box(4.6,.34,.8,.06),ST3,M((0,1.5,-O-.15)))
    for sx in (1,-1):
        for sz in (1,-1): [q.add(box(1.1 if j%2 else .86,.98,1.1 if j%2 else .86,.05),ST3,M((sx*(O-.30),OUT+.4+j*1.0,sz*(O-.30)))) for j in range(13)]
    for y,h,e in ((OUT+.1,1.0,.34),(y1-.9,.4,.26),(y1,.42,.62)): q.add(plain(2*O+2*e,h,2*O+2*e),ST3,M((0,y,0))) if y>H else [q.add(plain(2*O+2*e,h,.5),ST3,M((0,y,-O-e+.25))),q.add(plain(.5,h,2*O),ST3,M((O+e-.25,y,0))),q.add(plain(.5,h,2*O),ST3,M((-O-e+.25,y,0)))]
    for s in (0,1,3): # niches and pilasters
        mm=M((0,0,0),(0,[PI,HP,0,-HP][s],0)); [q.add(plain(.7,y1-OUT-1.4,.2),ST3,mm @ M((x,(y1+OUT)/2+.1,O+.05))) for x in (-5.6,-2.9,2.9,5.6)] 
    for x in (-7.0,-4.2,4.2,7.0): # slim windows in front and behind, lit through the shelves
        for zz,n in ((-O-.04,PI),(O+.04,0)): m_=M((x,0,zz),(0,n,0)); [q.add(quad(1.0,h,0),'#5b6a86',m_ @ M((0,y,0)),glow=('#ffc46a',2.0,'#a9c4d8',.25),var=0) for y,h in ((3.0,3.2),(8.0,2.8))]; [q.add(plain(.05,h,.05),'#4a3a30',m_ @ M((0,y,.02))) for y,h in ((3.0,3.2),(8.0,2.8))]; [q.add(box(1.3,.2,.3,.04),ST3,m_ @ M((0,y,.06))) for y in (1.3,4.7,6.5,9.5)]
    # drum, dome, lantern
    dr=Piece(); dr.add(cyl(7.2,7.2,.9,40),ST3,M((0,y1+.2,0))); dr.add(cyl(6.4,6.4,3.2,40),ST_,M((0,y1+.9,0))); dr.add(cyl(6.9,6.9,.5,40),ST3,M((0,y1+4.1,0)))
    for k in range(16): a=k/16*TAU; m_=M((0,0,0),(0,a,0)); dr.add(quad(1.0,1.9,6.44),'#5b6a86',m_ @ M((0,y1+2.6,0)),glow=('#ffc46a',2.2,'#a9c4d8',.25),var=0); m_=M((0,0,0),(0,a+TAU/32,0)); dr.add(lathe([(.24,0),(.20,2.8),(.30,3.1)],7),ST3,m_ @ M((0,y1+1.0,6.55)))
    prof=[(math.cos(v*HP)*6.5,y1+4.6+5.0*math.sin(v*HP)) for v in np.linspace(0,.93,10)]; V,F=lathe(prof,48); dr.add((V,F),lambda V:np.where(((np.arctan2(V[:,2],V[:,0])*48/TAU+.5).astype(int)%4==0)[:,None],hexc('#3a7068'),hexc('#4f8f82')),var=.03); [dr.add(tube([(math.cos(a)*r_*1.006,y,math.sin(a)*r_*1.006) for r_,y in prof],.09,4),'#63a294',var=0) for a in np.arange(16)*TAU/16]
    ty=prof[-1][1]; dr.add(cyl(1.0,1.0,.4,14),ST3,M((0,ty-.1,0))); dr.add(cyl(.66,.66,1.4,10),'#ffe0a0',M((0,ty+.3,0)),glow=('#ffc46a',2.4,'#dff0f4',.3),var=0); [dr.add(cyl(.09,.09,1.4,6),ST3,M((math.cos(a)*.78,ty+.3,math.sin(a)*.78))) for a in np.arange(8)*TAU/8]; dr.add(lathe([(1.0,0),(.8,.35),(.2,.9),(.08,1.3),(0,1.5)],14),'#4f8f82',M((0,ty+1.7,0))); dr.add(ball(.16,8,6),GOLD,M((0,ty+3.25,0))); q.put(dr); meta['glow'].append([0,ty+1.0,0,2.4])
    # portico: platform, steps, six pillars, a gable with an open book
    pt=Piece(); pt.add(plain(15.5,-OUT+.0,4.4),ST2,M((0,OUT/2,O+2.2))); pt.add(plain(15.4,.03,4.4),ST3,M((0,.0,O+2.2))); n=6
    for i in range(n): pt.add(plain(11.6+.0*i,-OUT/n,.52),[ST3,'#d0c4ac'][i%2],M((0,OUT+(-OUT)*(n-i-.5)/n-.0,O+4.4+.26+i*.52)))
    for i in range(6): x=-6+i*2.4; x and pt.add(lathe([(.60,0),(.60,.22),(.50,.34),(.44,.5),(.40,5.6),(.42,5.7),(.62,6.0),(.62,6.2)],14),ST3,M((x,0,O+3.4)))
    pt.add(box(15.2,.9,4.0,.08),ST_,M((0,6.65,O+2.1))); pt.add(box(15.9,.34,4.5,.06),ST3,M((0,7.2,O+2.1))); z=O+4.35; V=[(-7.8,7.35,z),(7.8,7.35,z),(0,10.2,z),(-7.8,7.35,O),(7.8,7.35,O),(0,10.2,O)]; pt.add((V,[(0,1,2)]),ST_); pt.add((V,[(1,4,5),(1,5,2),(3,0,2),(3,2,5)]),'#5f7a78'); [pt.add(tube([(k*8.0,7.40,z+.05),(0,10.35,z+.05)],.17,6),ST3) for k in (1,-1)]
    bk=M((0,8.35,z+.12)); [pt.add(slab([(0,-.55),(k*1.7,-.30),(k*1.7,.75),(0,.50)],.16,.03),'#8f2a38',bk) for k in (1,)] if False else None
    for k in (1,-1): P=[(0,-.55),(k*1.65,-.32),(k*1.65,.72),(0,.48)]; P=P if k>0 else P[::-1]; pt.add(slab(P,.14,.03),'#8f2a38',bk); pt.add(slab([(p[0]*.92,p[1]*.86+.03) for p in P],.12,.03),'#fbf3de',bk @ M((0,0,.08))); [pt.add(plain(1.0,.06,.02),'#a08a68',bk @ M((k*.80,.36-i*.17,.155),(0,0,k*.14)),var=0) for i in range(4)]
    for x in (-4.8,4.8): pt.add(tube([(x*.5,6.2,O+2.2),(x*.5,5.4,O+2.2)],.03,4),'#2c3440'); pt.add(lathe([(.16,4.7),(.26,5.2),(.10,5.4),(0,5.45)],7),'#ffe0a0',M((x*.5,0,O+2.2)),glow=('#ffb95a',7,'#fff2d0',.4),var=0); meta['bulb'].append([x*.5,5.0,round(O+2.2,2),1.1]); meta['glow'].append([x*.5,4.6,O+2.2,1.6])
    W['front'].put(pt)
    # the wings: reading rooms with tall windows, books behind the glass
    for k in (1,-1):
        w=Piece(); x0,x1=O,O+15; z0,z1=-7.0,5.2; yt=6.6; sg=lambda a,b:(min(k*a,k*b),max(k*a,k*b)); a,b=sg(x0,x1); keep=q[:]; 
        block(a,b,z0,z1,OUT-.6,yt,ST_,(3,) if k>0 else (1,)); q.add(plain(b-a+.7,.4,z1-z0+.9),ST3,M(((a+b)/2,yt,(z0+z1)/2))); V=[(a,yt+.2,z0-.3),(b,yt+.2,z0-.3),(b,yt+.2,z1+.3),(a,yt+.2,z1+.3)]; e=3.4; tp=[(a+(e if k<0 else 0),yt+2.6,-.9),(b-(e if k>0 else 0),yt+2.6,-.9)]; q.add((V+tp,[(3,2,5),(3,5,4),(1,0,4),(1,4,5)]+([(2,1,5)] if k>0 else [(0,3,4)])),'#5f7a78')
        for zz,n in ((z0-.04,PI),(z1+.04,0)):
            for i in range(6):
                m_=M((k*(x0+1.6+i*2.35),0,zz),(0,n,0)); P=[(-.72,.2),(.72,.2)]+[(math.cos(t)*.72,3.9+math.sin(t)*.72) for t in np.linspace(0,PI,9)]; q.add(slab([(p[0]*1.25,(p[1]-2)*1.1+2.05) for p in P],.16,.03),ST3,m_); q.add(([(p[0],p[1],.10) for p in P],[(0,j,j+1) for j in range(1,len(P)-1)]),'#5b6a86',m_,glow=('#ffc46a',2.1,'#a9c4d8',.25),var=0); [row(q,-.62,.62,y,.13,.62,i*31+int(y*9)) if False else None for y in ()]
                [q.add(plain(1.2,.42,.02),'#7a4a30',m_ @ M((0,y,.11)),glow=('#ff9a40',.25,'#7a4a30',.05),opt=1) for y in (.55,1.30)]; [q.add(plain(.05,4.2,.05),'#4a3a30',m_ @ M((x,2.3,.12))) for x in (-.24,.24)]; q.add(plain(1.4,.05,.05),'#4a3a30',m_ @ M((0,2.2,.12))); q.add(plain(1.4,.05,.05),'#4a3a30',m_ @ M((0,3.6,.12)))
        q.add(box(.9,2.2,.9,.05),'#8a6a5a',M((k*(O+11),yt+2.9,-.9))); meta['chim'].append([k*(O+11),yt+4.2,-.9])
    W['skin'].put(q)
def outside_(meta):
    def col(V):
        x,z=V[:,0],V[:,2]; n=noise(x/5,z/5)[:,None]; c=hexc('#7f9a52')*(1+.14*n); k=smooth(.1,.6,noise(x/11+4,z/11))[:,None]; c=c*(1-k*.4)+hexc('#a8a052')*k*.4; s=smooth(1.35,1.02,lake(x,z))[:,None]; c=c*(1-s)+hexc('#b7a47c')*s; r=np.hypot(x,z); f=smooth(60,150,r)[:,None]; return c*(1-f)+hexc('#8f9a6a')*f
    rings(W,ground,col,far,r0=9.4,r1=262,na=132,cut=lambda c:(np.abs(c[:,0])<8)&(np.abs(c[:,2])<8),grow=.095)
    V,F=grid(46,22,lambda u,v:(-84+168*u,OUT-2.55,-112+76*v)); c=V[F].mean(1); F=F[lake(c[:,0],c[:,2])<1.28]; W['water'].add((V,F if normals(V,F)[0][1]>0 else F[:,::-1]),'#3d6f86',var=0)
    ways(W,RC,ground,far,'#c2b08a',1.6,20)
    # the square: rings of cobbles, a fountain with a stone pile of books
    CX,CZ,Rq=0,25,12.5
    for i in range(9): r0,r1=Rq*i/9,Rq*(i+1)/9-.05; V,F=grid(1,max(10,int(r1*5)),lambda u,v:(CX+math.cos(v*TAU)*(r0+(r1-r0)*u),OUT+.06,CZ+math.sin(v*TAU)*(r0+(r1-r0)*u))); split((V,F if normals(V,F)[0][1]>0 else F[:,::-1]),['#a59c98','#948b8a','#b0a69e'][i%3],far,var=.10)
    V,F=grid(8,3,lambda u,v:(-5.6+11.2*u,OUT+.05,13.6+4*v)); split((V,F if normals(V,F)[0][1]>0 else F[:,::-1]),'#9c9390',far,var=.10)
    f=Piece(); f.add(lathe([(2.7,0),(2.75,.5),(2.6,.62),(2.4,.60),(2.35,.3)],32),ST3); f.add(lathe([(2.38,.42),(0,.42)],28),'#5fa0b8',glow=('#6a90d0',.12,'#a8d8e8',.25),var=0); f.add(lathe([(.6,.2),(.45,.9),(.75,1.2),(.7,1.32),(0,1.32)],16),ST2); [f.add(box(1.25-.12*i,.24,.9-.06*i,.05),[ST3,ST2][i%2],M((0,1.45+i*.25,0),(0,i*.45,0))) for i in range(4)]; [f.add(box(.60,.07,.72,.03),ST3,M((k*.30,2.52,0),(0,0,k*.18))) for k in (1,-1)]; W[far(CX,CZ)].put(f,M((CX,OUT,CZ),scl=1.1)); meta['fountain']=[CX,OUT+2.9,CZ]
    lampp=[(-9,17),(9,17),(-9,33),(9,33),(-4,14.6),(4,14.6),(-22,20.4),(22,20.4),(-36,20),(36,20),(2.6,42),(-2.6,54),(15,-15),(-15,-15),(27,-25),(-28,-25)]
    for x,z in lampp: W[far(x,z)].put(lamppost(3.2),M((x,g(x,z)+.04,z),(0,x,0),1.12)); meta['glow'].append([x,g(x,z)+3.6,z,1.8]); meta['bulb'].append([x,round(g(x,z)+4.05,2),z,1.0])
    bn=Piece(); [bn.add(box(1.9,.06,.14,.02),'#8a5a34',M((0,.52,-.16+i*.16))) for i in range(3)]; [bn.add(box(1.9,.14,.05,.02),'#8a5a34',M((0,.74+i*.18,-.26))) for i in range(2)]; [bn.add(box(.08,.95 if False else .5,.5,.02),'#2c3440',M((k*.8,.26,0))) for k in (1,-1)]; [bn.add(box(.06,.62,.05,.01),'#2c3440',M((k*.8,.72,-.28))) for k in (1,-1)]
    for a in (.5,2.6,3.7,5.8): x,z=CX+math.cos(a)*9.6,CZ+math.sin(a)*9.6; W[far(x,z)].put(bn,M((x,OUT+.06,z),(0,-a-HP,0),1.1))
    for x,z in ((-12,-24),(12,-25)): W[far(x,z)].put(bn,M((x,g(x,z)+.03,z),(0,PI,0),1.1))
    # trees in their autumn colours, near ones fine, in rows along the walks and in groves
    T=[(-17,11.5),(17,11.5),(-14.5,16.5),(14.5,16.5),(-14,32),(14,32),(-13,-11.5),(13,-11.5),(-20,-14),(20,-15),(-9,-19),(8.5,-20)]
    for i,(x,z) in enumerate(T): W[far(x,z)].put(tree(i,1.35+.25*R(i),0 if i%2==0 else 1,i%5),M((x,g(x,z)-.05,z),(0,i,0)))
    n=0;i=0
    while n<150 and i<1500:
        i+=1; a,r=R(i*2.3)*TAU,22+110*R(i*1.7+4)**1.2; x,z=math.cos(a)*r,math.sin(a)*r
        if lake(x,z)<1.7 or offroad(x,z)<4 or (z>-2 and abs(x)<70 and z<112) or (abs(x)<29 and -12<z<10) or (abs(x)<8+.16*abs(z) and z<0 and z>-60): continue
        W[far(x,z)].put(tree(i,1.3+.7*R(i+3),1 if r<44 else 2,i%6),M((x,g(x,z)-.1,z),(0,i,0)),**(dict(opt=1) if n%3==0 and r>50 else {})); n+=1
    for i in range(46): # a little wood on the hill, evergreen
        a=-HP+(R(i)-.5)*3.6; r=112+44*R(i+7); x,z=math.cos(a)*r,math.sin(a)*r
        if lake(x,z)>1.5: W[far(x,z)].put(pine(i,1.7+R(i),2),M((x,g(x,z),z)))
    # an island with a round temple, rowing boats at a landing stage
    il=Piece(); il.add(lathe([(7,-.6),(6,.3),(3,.8),(0,.9)],16),'#7f9a52'); [il.add(cyl(.22,.22,3.2,8),ST3,M((math.cos(a)*2,.8,math.sin(a)*2))) for a in np.arange(8)*TAU/8]; il.add(cyl(2.5,2.5,.4,20),ST3,M((0,4.0,0))); il.add(lathe([(2.4,4.4),(2.0,5.3),(1.0,6.1),(0,6.3)],18),'#4f8f82'); il.add(cyl(2.4,2.4,.3,18),ST3,M((0,.7,0))); il.add(ball(.3,7,5),'#ffe0a0',M((0,3.4,0)),glow=('#ffb95a',7,'#fff2d0',.4),var=0); W['land6'].put(il,M((-6,OUT-2.6,-74))); W['land6'].put(tree(3,1.5,1,1),M((-10.4,OUT-2.4,-74))); W['land6'].put(tree(5,1.2,1,4),M((-2.2,OUT-2.4,-76))); meta['glow'].append([-6,OUT+1,-74,2.4]); meta['bulb'].append([-6,OUT+.8,-74,1.8])
    d=Piece(); [d.add(box(1.8,.08,.34,.02),'#8a6a48',M((0,.2,-i*.38))) for i in range(16)]; [d.add(cyl(.09,.09,1.6,6),'#5e4230',M((x,-.9,-z))) for x in (.8,-.8) for z in (.2,2.8,5.6)]; W[far(9,-46)].put(d,M((9,OUT-2.45,-44.4)))
    for x,z,a,c in ((11.6,-47,.3,'#b8483c'),(6.4,-49,-.4,'#2f6f8f')): b=Piece(); b.add(slab([(-1.5,0),(-1.1,-.42),(1.0,-.42),(1.7,0),(1.0,.42),(-1.1,.42)],.3,.08),c,M((0,.05,0),(-HP,0,0))); b.add(plain(1.9,.04,.6),'#d9b07a',M((0,.19,0))); [b.add(plain(.22,.06,.74),'#8a6a48',M((x_,.24,0))) for x_ in (-.5,.4)]; W[far(x,z)].put(b,M((x,OUT-2.5,z),(0,a,0)))
    # the town round the square
    def line(P0,P1,ry,seed,h0,h1,d=9,shop=True,fine=False,gap=None,opt=0):
        P0,P1=np.array(P0,float),np.array(P1,float); L=np.linalg.norm(P1-P0); t=(P1-P0)/L; s=0;i=seed
        while s<L-3:
            w=min(6.2+3*R(i+2),L-s); w=w if L-s-w>4 else L-s; c=P0+t*(s+w/2); h=h0+(h1-h0)*R(i+5)
            if gap is None or not gap(*c): W[far(*c)].put(house(i,w,h,d,(0,),shop,fine),M((c[0],g(*c)-.15,c[1]),(0,ry,0)),**(dict(opt=1) if opt and i%opt==0 else {}))
            s+=w; i+=1
    gp=lambda x,z:abs(x)<4.6
    line((-58,44),(58,44),PI,3,7,10.5,fine=True,gap=gp); line((-34,30),(-34,40),HP,31,7,10); line((34,30),(34,40),-HP,41,7,10); line((-66,28),(-38,30),PI,51,7,10); line((38,30),(66,28),PI,61,7,10); line((-66,9),(-40,10),0,71,6.5,9); line((40,10),(66,9),0,81,6.5,9)
    for k,z in enumerate((58,72,88,106)): line((-70,z),(70,z),PI,100+k*40,7,11,shop=False,gap=gp,opt=0 if k<1 else 2)
    ch=chapel(); W[far(-22,64)].put(ch,M((-24,g(-24,64),65),(0,PI,0),1.7),paints(3)); meta['glow'].append([-24,OUT+9.5,62,2])
    for i in range(26): x=(1 if i%2 else -1)*(8+R(i)*52); z=[51,65,80][i%3]; W[far(x,z)].put(tree(i,1.1+.5*R(i),2,i%5),M((x,g(x,z),z)))
    fl=Piece() # fallen leaves on the grass and the steps
    for i in range(420):
        a,r=R(i*3.1)*TAU,11+26*R(i*1.9+2); x,z=math.cos(a)*r,math.sin(a)*r
        if (abs(x)<25 and -7.4<z<9.4) or (abs(x)<8 and z<17) and z>0: continue
        y=g(x,z)+(.11 if math.hypot(x-CX,z-CZ)<Rq else .05); q=R(i+5)*TAU; s=.10+.07*R(i); W[far(x,z)].add(([(x+math.cos(q)*s,y,z+math.sin(q)*s),(x-math.sin(q)*s*.6,y+.02,z+math.cos(q)*s*.6),(x-math.cos(q)*s,y,z-math.sin(q)*s),(x+math.sin(q)*s*.6,y+.02,z-math.cos(q)*s*.6)],[(0,2,1),(0,3,2)]),['#d0803a','#b85a2e','#d8a848','#a84a30'][i%4],var=0,**(dict(opt=1) if i%2 else {}))
    mountains(W,((250,34,110,'#7f8a5c','#a3a88a',70),(318,62,120,'#6f7ea8','#9fb0cc',44)),base=OUT-3)
def layout():
    meta=dict(glow=GLOW,bulb=BULB,chim=[])
    for i in range(12):
        for k in range(12): x,z=-A+(i+.5)*2*A/12,-A+(k+.5)*2*A/12; w=A/12-.012; V,F=grid(2,2,lambda u,v:(x-w+2*w*u,0,z-w+2*w*v)); split((V,F[:,::-1]),['#9a7a58','#5a3e2e'][(i+k)%2],var=.06)
    split((lambda q:(q[0],q[1][:,::-1]))(grid(12,12,lambda u,v:(-A+2*A*u,-.02,-A+2*A*v))),'#2e1a11',var=0)
    RUG=((5.30,GOLD),(5.18,'#1d4a4a'),(4.80,GOLD),(4.70,'#23605c'),(3.80,GOLD),(3.70,'#1a4646'),(0,''))
    for i,((r1,c),(r0,_)) in enumerate(zip(RUG,RUG[1:])): n=max(1,int((r1-r0)/.45)); V,F=grid(n,64,lambda u,v:((r0+(r1-r0)*u)*math.cos(v*TAU),.030,(r0+(r1-r0)*u)*math.sin(v*TAU))); split((V,F[:,::-1]),c,var=0)
    for k in range(20): # open books woven into the ring
        a=k/20*TAU; T=M((math.cos(a)*4.25,.036,math.sin(a)*4.25),(0,-a-HP,0)); 
        for s in (1,-1): V=np.array([(0,0,-.13),(s*.24,0,-.19),(s*.24,0,.10),(0,0,.16)]); W[gnd(math.cos(a),math.sin(a))].add((V,[(0,2,1),(0,3,2)] if s>0 else [(0,1,2),(0,2,3)]),GOLD,T,var=0)
    walls(); bigwindow(); dome(); furniture(meta); building(meta); outside_(meta); O=A+.62
    meta['roads']=[[0,0,A+.5,0,0,A+2,0,0,O+4.0,0,OUT+.05,O+7.6,3,OUT+.08,19.5,7.4,OUT+.08,22,13,OUT+.1,21.3]+tracks([RC[0]],ground,.05,0)[0],[A+.3,0,7.74,A+1.2,0,7.74,A+2.2,0,7.74],[-A-.3,0,7.74,-A-1.2,0,7.74,-A-2.2,0,7.74]]+tracks([RC[0],RC[1],RC[2]],ground,.05,0)+[[A+.3,G2,7.74,A+1.2,G2,7.74,A+2.2,G2,7.74],[-A-.3,G2,7.74,-A-1.2,G2,7.74,-A-2.2,G2,7.74]]; return meta
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; meta=layout()
    L=[('POINT',(x,8.4,z),180) for x in (-5.4,5.4) for z in (-5.4,5.4)]
    cfg=dict(lamp=('#ffb35c',230),night=dict(sky=('#8a78b0','#2b3a80',1.0),sun=((6,9,-9),'#a9bcff',2.0,.06),up=.2,extra=[('POINT',(0,8.6,0),'#ffc98a',520,1.6),('POINT',(0,13.2,0),'#ffd08a',90,1.0)]+[(k,p,'#ffc080',e,1.3) for k,p,e in L]),day=dict(sky=('#ffe9cc','#9ccaf0',1.15),sun=((8,10,-9),'#ffe9c4',4.0,.03),up=.2,lamps=.12,extra=[('POINT',(0,8.6,0),'#fff0dc',760,2.0),('POINT',(0,13.2,0),'#fff0dc',220,1.4)]+[(k,p,'#fff0dc',e*1.6,1.6) for k,p,e in L]))
    finish(out,'library',W,meta,cfg,smp,after=lambda res:mirror(W,res,'water',(0,2,-14),('#8a6a9c','#1c2a62','#ffe6c0','#9ccaf0')))
