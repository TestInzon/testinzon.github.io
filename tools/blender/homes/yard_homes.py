# The ten yards. Read by yards.py.
GR,GR2,GR3=L3('#86b35a'),L3('#9cc267'),L3('#6f9f4c')
def lawn(x,z,a=GR,b=GR2,c=GR3): n=ns(x,z,.55); return blend(blend(a,b,sm(-.1,.8,n)),c,sm(.1,.9,-n)*.8)
FLOOR=-.17; WET=-.52
def shore(dry,damp,h,a,b,x,z):
    d=WET-h; w=blend(L3(a),L3(b),sm(.0,.55,d)); w=w*(1+.07*ns(x,z,1.6,2)+.05*ns(np.asarray(x)*.6,z,3.4,5))[...,None]; w=blend(w,L3('#ffffff'),sm(.035,.0,np.abs(d-.035-.03*ns(x,z,1.1,4)))*(.85 if damp else .25)+sm(.02,.0,np.abs(d-.20-.05*ns(x,z,.9,7)))*(.4 if damp else 0))
    if damp: dry=blend(dry,L3(damp),sm(-.16,-.02,d))
    return blend(dry,w,sm(-.004,.004,d))
def level(x,z,y=FLOOR,amp=.10): return y+amp*ns(x,z,.35,2)*sm(5,10,away(x,z))
@home
def wombat():
    E1,E2=L3('#b07c50'),L3('#9a6a42'); edge=lambda x,z:np.hypot(np.asarray(x,float)/5.6,(np.asarray(z,float)-2.2)/5.2)+.10*ns(x,z,.9)   # the ground dug bare before the burrow, then grass
    g=lambda x,z:sm(.98,1.25,edge(x,z))
    tun=lambda x,z:(np.abs(np.asarray(x,float)-.3)<2.1)&(np.asarray(z,float)<-1.9)&(np.asarray(z,float)>-10.2)
    D=dict(sky=('#7cc3ea','#e6f6ee'),tile='grass',blades=1900,fade=lambda x,z:np.where((np.abs(x)<4.6)&(z>-3),sm(3.35,4.15,np.maximum(np.abs(x),z)),1),hide=lambda x,z:(np.abs(x)<3.2)&(z>-2.2)&(z<3.0)|tun(x,z)|(np.abs(x)<4.2)&(z<.4)&(z>-9))
    D['h']=lambda x,z:np.where(tun(x,z),-1.6,.022+.16*g(x,z)+.10*ns(x,z,.5,1)*g(x,z))
    D['col']=lambda x,z:blend(blend(E1,E2,sm(-.3,.9,ns(x,z,1.3))),lawn(x,z),np.maximum(g(x,z)*(1-path(x,z,.7)),0))
    D['green']=lambda x,z:g(x,z)*(1-path(x,z,.95))
    def mound(G):
        gm=mat('#8ab75c','grass',.95)
        def f(u,v):
            # from the mouth of the burrow outwards and over the back: a round green hill with roots at its edge
            a=-.10+(math.pi+.20)*u; s,c=math.sin(a),-math.cos(a); w,h=3.62,4.55; y0=(max(0,s)**.62*h if s>0 else -.1)*(.955+.05*min(1,v*8)); x0=c*w*(.955+.05*min(1,v*8))
            k=v**.8; up=max(0,s); X=x0*(1+.98*k)+c*.4*k; Y=y0+((1.35+.75*max(0,1-up)*(up>.35))*math.sin(min(1,v*1.7)*HP)-1.0*max(0,v-.5)**1.3*2.6)*min(1,up*1.5); Y=Y*(1-float(sm(.42,1,v))*(1-up)**.5); Zz=.30+.42*min(1,v*10)+.26*math.sin(v*math.pi)-5.6*k*k*up-1.5*k*(1-up)
            n=.10*math.sin(X*2.1+Zz)+.07*math.sin(X*4.3-Y*2); return (X,max(-.5,Y+n*min(1,v*3)-(.6*v if up<.12 else 0)),Zz+n*.5)
        sheet(gm,f,64,16,uvs=(22,8),vary=0)
        q=random.Random(5)
        for i in range(150): # grass hanging over the mouth
            u=.06+.88*q.random(); p=Vector(f(u,.02+.05*q.random())); leaf2(mat(q.choice(('#7fb04f','#98c465','#6d9f45')),None,.8),p,(.5*(q.random()-.5),-.75,.7),.30+.22*q.random(),.10)
        for i in range(60): u=.1+.8*q.random(); v=.12+.5*q.random(); p=Vector(f(u,v)); leaf2(mat('#94c262',None,.8),p,(.5*(q.random()-.5),1,.3),.3,.08); 
        for i in range(26): u=.12+.76*q.random(); v=.10+.4*q.random(); p=Vector(f(u,v)); bloom(p+Vector((0,.08,.05)),.075,q.choice(('#ffffff','#ffd86b','#ff9fb0')),(0,.7,.8))
        return f
    def stuff(G):
        f=mound(G); q=random.Random(2); p=Vector(f(.36,.42)); round_tree(p.x,p.z,p.y-.2,2.3,'#7ba653',3)
        # heaps of what was dug out, a spade in one of them; boards, carrots in a row
        for x,z,r in ((-4.9,5.0,.75),(-5.7,5.7,.5),(5.0,4.4,.6)): sheet(mat('#a06d45','soil',.98),lambda u,v,x=x,z=z,r=r:(x+math.cos(u*TAU)*r*v,at(x,z,G)-.05+r*.72*(1-v**1.5)*(1+.1*math.sin(u*19)),z+math.sin(u*TAU)*r*.9*v),22,7,vary=0)
        y=at(-4.7,5.2,G); rod(mat('#b98350','wood',.7),(-4.7,y+.35,5.2),(-4.45,y+1.45,5.3),.026,8); ring(mat('#c0563c',None,.5),.07,.02,(-4.44,y+1.5,5.3),u=14,v=6)
        for i in range(9): x=2.9+.42*(i%5)+.2*(i>4); z=6.9+.55*(i>4); carrot(x,z,G)
        rails(G,[(6.4,3.2),(6.7,5.2),(6.6,7.3),(6.0,9.2)]); steps(G,'#b9a48c',0,.5)
        for x,z,r in ((-6.3,7.4,.55),(-7.3,4.0,.7),(7.6,6.2,.6),(-4.6,9.6,.42),(5.2,10.6,.5)): bush(x,z,G,r,'#7fae54',60,'#ffffff' if x<0 else '#ffd86b')
        for i,(x,z,r) in enumerate(((-3.4,5.6,.2),(-3.1,5.9,.12),(3.7,5.3,.24),(4.2,5.8,.14),(-2.6,8.7,.17),(2.2,9.6,.2),(6.9,9.0,.3))): stone(x,z,G,r,'#b9ab98',seed=i)
        for x,z,s in ((-3.9,7.3,1.3),(-3.65,7.45,.8),(-4.15,7.55,.6),(4.6,8.4,1.2),(4.4,8.6,.7)): shroom(x,z,G,s)
        flowers(G,46,('#ffffff','#ffd86b','#ffb3c0'),(-8,8,5.5,15))
    def land(G): around(34,3,17,30,lambda x,z,q,i:round_tree(x,z,0,3.2+2.2*q.random(),q.choice(('#7ba653','#6b9a4c','#8fb566')),i)); ringhill(46,6.5,1.5,1,2,'#7fb07a',.22); ringhill(80,15,3,1,5,'#8fbab0',.45); farground('#86b35a',17,60); clouds(((-150,17,8),(-60,14,7),(-20,19,9),(28,13,7),(70,21,9),(130,15,8)))
    D.update(grain=g,bare='soil')
    D.update(stuff=stuff,land=land); return D
def bush_at(p,r,c): ball(mat(shade(c,.55),None,.9),r*.78,p+Vector((0,r*.45,0)),(1,.8,1),u=12,v=8,vary=0); tuft(mat(c,None,.65),p+Vector((0,r*.5,0)),r,60,.3*r/.5,.13*r/.5,(1,.8,1),up=.35)
def carrot(x,z,G): y=at(x,z,G); ball(mat('#a06d45','soil',.98),.19,(x,y,z),(1,.45,1),u=10,v=6); ball(mat('#f08a3c',None,.6),.06,(x,y+.09,z),(1,.6,1),u=8,v=5); [leaf2(mat('#6fae46',None,.7),(x,y+.1,z),(math.cos(a)*.5,1,math.sin(a)*.5),.32,.08) for a in (0,1.2,2.5,3.7,5)]
def shroom(x,z,G,s): y=at(x,z,G); lathe(mat('#f6ead6',None,.7),[(.05*s,0),(.035*s,.12*s),(.045*s,.2*s)],(x,y,z),seg=10); ball(mat('#cf5a41',rough=.4,coat=.4),.13*s,(x,y+.18*s,z),(1,.8,1),cut=0,u=16,v=10); [ball(mat('#fffaf0',None,.5),.02*s,(x+math.cos(a)*.085*s,y+.24*s,z+math.sin(a)*.085*s),(1,.6,1),u=6,v=4) for a in (.4,1.6,2.8,4.1,5.3)]
def farground(c,d0,d1,y=-.05,a0=0,a1=TAU,g='grass'): sheet(mat(c,g,.95),lambda u,v:(MID[0]+math.sin(a0+(a1-a0)*u)*(d0-1.5+(d1-d0+1.5)*v),y-.1*(v<.01),MID[1]-math.cos(a0+(a1-a0)*u)*(d0-1.5+(d1-d0+1.5)*v)),96,10,vary=0,uvs=(60,24))

SKYB=('#6cbcec','#dcf0f8')
DECK=lambda x,z:(np.abs(x)<3.6)&(z>-2.2)&(z<3.9)
def around_path(x,z,w=.95): return 1-path(x,z,w)
SD,SD2=L3('#ecd9a8'),L3('#e0c98f')
def beach(x,z): return blend(SD,SD2,sm(-.2,.9,ns(x,z,.7)))
def boat(x,z,G,c,q=.5,s=1):
    y=at(x,z,G); M_=T((x,y+.12,z),(0,q,.10),s)
    for m,k,o in ((mat(c,'wood',.5),1,0),(mat('#fff6e4','wood',.6),.9,.05)):
        def f(u,v,k=k,o=o): t=(u-.5)*2; w=.52*(1-abs(t)**2.6)*k; a=(v-.5)*math.pi; return (t*1.45*k,o+.55*(1-math.cos(a)**.8)*(.8+.35*t*t)+.10*t*t,math.sin(a)*w)
        sheet(m,f,22,10,M=M_,vary=0)
    [box_M(mat('#c98f58','wood',.6),(.24,.04,.86),M_ @ Matrix.Translation((a,.40,0))) for a in (-.45,.4)]
def stair(G,c,x0=-1.0,x1=1.0,z=4.12,n=2,d=.42): # broad steps from the deck to the ground
    y0=-.02; y1=at((x0+x1)/2,z+d*n,G)
    for i in range(n): h=y0+(y1-y0)*(i+1)/(n+1); box(mat(c,'wood',.7),x1-x0,.10,d,((x0+x1)/2,h-.02,z+d*(i+.5)),r=.02); box(mat(shade(c,.8),'wood',.8),x1-x0-.12,abs(h-y1)+.1,d*.8,((x0+x1)/2,(h+y1)/2-.08,z+d*(i+.5)-.04),r=0)
def pier(G,c,x0,x1,z0,z1,y): # boards on posts
    n=int((z1-z0)/.26); m=mat(c,'old',.85)
    for i in range(n): box(m,x1-x0,.07,.245,((x0+x1)/2+.02*math.sin(i*5),y,z0+(i+.5)*(z1-z0)/n),(0,.012*math.sin(i*7),0),r=.012,vary=.22)
    for z in (z0+.4,(z0+z1)/2,z1-.3): [cyl(mat('#7d5c3e','bark',.95),.10,.10,1.9,(x,y-.55,z),seg=9) for x in (x0+.05,x1-.05)]
@home
def dolphin(): # a boathouse on the sand, the sea on both sides
    D=dict(sky=SKYB,tile='sand',tilesize=2.2,blades=500,blade=[.34,.03],hide=DECK)
    sh=lambda x,z:sm(8.6,11.5,np.abs(np.asarray(x,float)-1.0)+.9*ns(x,z,.35)+.55*np.maximum(0,2-np.asarray(z,float)))     # where the water begins
    D['h']=lambda x,z:np.maximum(level(x,z,-.17,.12)-1.0*sh(x,z)**1.5,WET)
    foam=lambda x,z:sm(.16,.0,np.abs(sh(x,z)-.42))
    D['col']=lambda x,z:shore(beach(x,z),'#c9b07c',level(x,z,-.17,.12)-1.0*sh(x,z)**1.5,'#7fd3e6','#2f9bd6',x,z)
    D['green']=lambda x,z:sm(.35,.8,ns(x,z,.8,3))*around_path(x,z,1.5)*sm(5.6,6.6,np.abs(x))*(1-sm(0,.1,sh(x,z)))*(np.asarray(z)>-1)
    def stuff(G):
        stair(G,'#d8b483',-1.15,1.15); pier(G,'#c9a06d',-.75,.75,5.3,9.6,-.10+.0)
        
        boat(4.6,7.2,G,'#e8574d',-.5,1.1); ring(mat('#f7c531',None,.6),.42,.13,(-3.3,.02,6.0),(HP-.25,0,.2),u=24,v=9); [ring(mat('#ffffff',None,.6),.42,.134,(-3.3,.02,6.0),(HP-.25,0,.2+q),u=5,v=9,arc=.5) for q in (0,TAU/4,TAU/2,TAU*.75)]
        q=random.Random(3)
        for x,z,c in ((-2.3,7.4,'#ffd3c4'),(2.4,6.2,'#fff0dc'),(1.7,9.4,'#f7b7a8'),(-4.4,8.8,'#ffe3ae'),(-1.6,10.6,'#ffd3c4'),(3.2,10.2,'#fff0dc'),(5.6,5.0,'#f7b7a8')): shell_(x,z,G,.13,c,q.random()*6)
        for x,z,c in ((-2.9,8.4,'#f08a5d'),(2.9,8.0,'#e8574d'),(-5.4,6.6,'#f6b04a')): star_(x,z,G,.2,c,q.random()*6)
        for x,z,r in ((-6.2,5.2,.5),(-6.9,6.0,.32),(6.9,4.6,.55),(7.3,8.9,.4),(-5.6,10.4,.36)): stone(x,z,G,r,'#b9b4ac',seed=int(r*100))
        P=[(-1.35,z) for z in (4.9,6.9,8.9,10.6)]; [cyl(mat('#a8794e','wood',.8),.07,.06,1.0,(x,at(x,z,G)+.42,z),seg=9) for s in (1,-1) for x,z in [(s*a,b) for a,b in P[:3]]]
        for s in (1,-1): tube(mat('#f1e3c8','cord',.9),[v for i in range(2) for v in ((s*1.35,at(1.3,P[i][1],G)+.84,P[i][1]),(s*1.35,at(1.3,P[i][1]+1,G)+.62,P[i][1]+1))]+[(s*1.35,at(1.3,8.9,G)+.84,8.9)],.022,6,4)
        ball(mat('#ee5f52',None,.4),.26,(-4.2,at(-4.2,5.0,G)+.24,5.0),u=20,v=12); [ball(mat('#ffffff',None,.4),.262,(-4.2,at(-4.2,5.0,G)+.24,5.0),(.35,1,1),(0,.6,.4),u=20,v=12)]
    def land(G): sea('#2f9bd6',-HP*1.55,HP*1.55,11); farground('#ecd9a8',15,30,-.05,HP*1.45,TAU-HP*1.45,'sand'); ringhill(42,3.5,1.2,2,3,'#a9c98a',.15,arc=(HP*1.5,TAU-HP*1.5)); ringhill(120,9.5,.8,2,4,'#4f9f70',.3,arc=(-1.2,1.0)); around(12,3,24,34,lambda x,z,q,i:round_tree(x,z,-.4,3+1.5*q.random(),'#7fb060',i),(HP*1.55,TAU-HP*1.55)); clouds(((-150,15,8),(-50,7,8),(-12,12,9),(24,6,7),(60,14,9),(120,18,9)))
    D.update(grain=lambda x,z:0*x,bare='sand')
    D.update(stuff=stuff,land=land); return D
@home
def cockatoo(): # a garden above the sea: yellow flowers, a picket fence
    D=dict(sky=SKYB,tile='grass',blades=1900,hide=DECK); D['h']=lambda x,z:level(x,z)
    D['col']=lambda x,z:blend(lawn(x,z,L3('#93bd5f'),L3('#a9cb70'),L3('#7cab52')),SD2,path(x,z,.62)); D['green']=lambda x,z:around_path(x,z)*(1-under(x,z))
    def stuff(G):
        stair(G,'#ffe08a',-1.15,1.15,n=1); steps(G,'#e9dfc8',0,.5); fence(G,[(-8.2,1),(-8.0,4.5),(-7.6,7.6),(-6.6,10.4)],'#ffffff'); fence(G,[(8.2,0),(8.1,3.4),(7.7,6.8),(6.8,10.2)],'#ffffff')
        for x,z,r,f in ((-5.1,3.6,.62,'#FEE23D'),(-5.8,4.7,.45,'#ffffff'),(5.2,3.2,.6,'#FEE23D'),(6.0,4.4,.5,'#ff9f7a'),(-6.2,8.2,.5,'#ff9f7a'),(5.6,8.8,.48,'#FEE23D'),(-3.6,12.6,.5,'#FEE23D'),(4.0,13.4,.5,'#ffffff')): bush(x,z,G,r,'#7fb053',60,f,.075)
        tree(7.2,-1.5,G,5.2,3,'#8db45f'); flowers(G,90,('#FEE23D','#FEE23D','#ffffff','#ffc24a'),(-7,7,5,15),.28,.07); 
        for x,z,c in ((-2.6,5.2,'#2D92CE'),(2.7,5.0,'#ee5f52')): pot(x,z,G,c,'#79ad4e','#FEE23D')
        y=at(3.6,6.6,G); small_birdhouse(3.7,y+1.35,6.9,.42,'#fbf6e9','#ee5f52','#2D92CE',1.6)
    def land(G): sea('#2f9bd6',-HP*1.1,HP*1.1,19); farground('#93bd5f',16,70,-.05,HP*1.05,TAU-HP*1.05); farground('#9cc06a',16,20,-.08,-HP*1.1,HP*1.1); ringhill(50,7,1.6,1,3,'#8fb873',.2,arc=(HP*1.0,TAU-HP*1.0)); ringhill(120,9.5,.8,2,4,'#4f9a6c',.3,arc=(-1.3,1.1)); around(16,3,22,36,lambda x,z,q,i:round_tree(x,z,-.2,3+1.8*q.random(),'#86b35c',i),(HP*1.15,TAU-HP*1.15)); clouds(((-150,15,8),(-50,8,8),(-10,13,9),(26,7,7),(64,15,9),(120,18,9)))
    D.update(grain=lambda x,z:1-path(x,z,.62),bare='sand')
    D.update(stuff=stuff,land=land); return D
def pot(x,z,G,c,leafy,fl,s=1):
    y=at(x,z,G); lathe(mat(c,'plaster',.6),[(.17*s,0),(.25*s,.34*s),(.28*s,.36*s),(.27*s,.42*s),(.22*s,.40*s),(0,.36*s)],(x,y,z),seg=18); tuft(mat(leafy,None,.65),(x,y+.62*s,z),.26*s,34,.18*s,.08*s,(1,.9,1),up=.6)
    if fl: [bloom((x+math.cos(a)*.2*s,y+(.72+.10*math.sin(a*3))*s,z+math.sin(a)*.2*s),.065*s,fl,(math.cos(a),1,math.sin(a)+.4)) for a in [i/7*TAU for i in range(7)]]
@home
def turtle(): # the lagoon's own beach
    D=dict(sky=('#ffb98f','#ffecd2'),tile='sand',tilesize=2.2,blades=420,blade=[.30,.035],fade=lambda x,z:np.where((np.abs(x)<4.6)&(z>-3),sm(3.35,4.2,np.maximum(np.abs(x),z)),1),hide=lambda x,z:(np.abs(x)<3.2)&(z>-2.2)&(z<3.0))
    sh=lambda x,z:sm(8.8,11.8,np.abs(np.asarray(x,float)+.6)+.9*ns(x,z,.35)+.5*np.maximum(0,1-np.asarray(z,float)))
    D['h']=lambda x,z:np.maximum(.03+.10*ns(x,z,.5,1)*sm(4.5,7,away(x,z))-1.0*sh(x,z)**1.5,WET)
    D['col']=lambda x,z:shore(blend(L3('#f3dfae'),L3('#e6cb8e'),sm(-.2,.9,ns(x,z,.7))),'#cdb27c',.03+.10*ns(x,z,.5,1)*sm(4.5,7,away(x,z))-1.0*sh(x,z)**1.5,'#8fe3d2','#2fb3a8',x,z)
    D['green']=lambda x,z:sm(.35,.8,ns(x,z,.8,3))*around_path(x,z,1.8)*sm(5.2,6.2,np.abs(x))*(1-sm(0,.1,sh(x,z)))*(np.asarray(z)>-1)
    def stuff(G):
        steps(G,'#d9cdb4',0,.5,z0=5.2)
        palm(-6.3,at(-6.3,2.4,G),2.4,5.2,1.0,1.25,3); palm(7.0,at(7.0,1.6,G),1.6,5.8,-1.1,1.3,5); palm(6.6,at(6.6,9.5,G),9.5,3.2,.6,.9,7)
        for x,z,r,f in ((-5.4,4.0,.6,'#ff6f91'),(-6.6,5.2,.45,'#ffd166'),(5.4,4.2,.6,'#ff6f91'),(-6.2,9.0,.5,'#ff8fa9'),(5.8,7.6,.42,'#ffd166')): bush(x,z,G,r,'#4f9f63',60,f,.11,.34,.15)
        q=random.Random(3)
        for x,z,c in ((-2.2,6.2,'#ffb7c5'),(2.3,7.4,'#fff0c9'),(-1.8,9.6,'#ffd3c4'),(3.0,10.4,'#ffb7c5'),(-3.6,7.8,'#fff0c9'),(1.8,12.2,'#ffd3c4')): shell_(x,z,G,.14,c,q.random()*6)
        for x,z,c in ((3.4,6.0,'#f08a5d'),(-3.0,11.2,'#e8574d')): star_(x,z,G,.2,c,q.random()*6)
        for x,z,r in ((-4.6,6.0,.26),(4.6,8.8,.3),(-7.2,7.0,.4)): stone(x,z,G,r,'#c4b69c',seed=int(r*100))
        boat(4.3,11.6,G,'#27b3a6',-.6,1.0)
        for i,(x,z) in enumerate(((-3.1,5.0),(3.1,5.0))): y=at(x,z,G); rod(mat('#c79a4e','wood',.8),(x,y,z),(x,y+1.15,z),.05,8); ball(mat('#ffd98a',glow=3),.13,(x,y+1.25,z),u=14,v=9); lathe(mat('#a4683a','thatch',.9),[(.26,0),(.02,.22)],(x,y+1.34,z),seg=14)
    def land(G):
        sea('#2fb3a8',-HP*1.7,HP*1.7,11); farground('#f3dfae',15,34,-.05,HP*1.6,TAU-HP*1.6,'sand')
        # before the house, for eyes that walk out there: palms where the beach ends, and green behind them
        around(13,5,19,31,lambda x,z,q,i:palm(x,-.05,z,4.2+2.6*q.random(),q.uniform(-1.4,1.4),1.5,i),(HP*1.5,TAU-HP*1.5)); around(16,8,20,33,lambda x,z,q,i:ball(mat(('#5f9f57','#6fae5f','#4f9063')[i%3],'grass',.95),1.1+1.2*q.random(),(x,-.1,z),(1.5,.7,1.2),u=16,v=9),(HP*1.5,TAU-HP*1.5)); ringhill(60,6.5,1.4,1,5,'#7cb888',.3,arc=(HP*1.45,TAU-HP*1.45))
        for a,d,r,k in ((-26,60,6,2),(20,75,7,2),(58,70,7,3),(-70,64,6,2),(105,60,6,2)):
            a=math.radians(a); x,z=math.sin(a)*d,4-math.cos(a)*d; y=0; ball(mat('#f2dfb2','sand',.95),r,(x,-.12*r,z),(1,.18,1),u=24,v=10,vary=0); ball(mat('#5fa86c','grass',.95),r*.62,(x,.2,z),(1,.42,1),u=18,v=10); [palm(x+(j-1)*2.4,.6,z,6+2*j,1.4*(-1)**j,2.0,j+k) for j in range(k)]
        ringhill(130,11,1.0,2,7,'#5fae93',.5,'#ffe0c4',arc=(-1.4,1.4)); clouds(((-140,15,8),(-46,6,7),(6,11,8),(44,6,7),(100,14,8)),'#fff1e2')
    D.update(grain=lambda x,z:0*x,bare='sand')
    D.update(stuff=stuff,land=land); return D
@home
def koala(): # high among the gum trees: the ground lies below the deck
    D=dict(sky=('#7cc0e6','#e2f2ee'),tile='grass',blades=1500,blade=[.24,.035],hide=lambda x,z:0*x>1); D['h']=lambda x,z:-2.3+.25*ns(x,z,.4,2)
    D['col']=lambda x,z:blend(blend(L3('#6f9a50'),L3('#89ae5e'),sm(-.2,.8,ns(x,z,.6))),L3('#a08258'),sm(.35,.8,ns(x,z,.8,5))*.6); D['green']=lambda x,z:sm(-.6,.2,ns(x,z,.8,6))
    def stuff(G):
        for x,z,h,k in ((-5.9,3.2,8.2,2),(6.6,2.0,8.6,5),(-7.4,8.0,7.4,7),(7.8,7.4,7.8,9),(-4.9,-3.2,8.0,11),(5.6,-4.4,8.8,13)): tree(x,z,G,h,k,'#7c9c62')
        q=random.Random(6)
        for i in range(15): x,z=(q.random()-.5)*15,4.9+9*q.random(); fern(x,z,G,.8+.5*q.random(),q.choice(('#5f9a48','#6fa852','#548c44')),6)
        for x,z,r in ((-3.4,6.4,.75),(3.6,6.0,.8),(-5.0,10.0,.7),(5.2,10.6,.75),(.2,11.8,.6)): bush(x,z,G,r,'#6f9f56',64,'#fff3b0' if x<0 else None,.07)
        for x,z,r in ((-1.6,8.2,.42),(2.0,8.8,.35),(1.2,6.6,.28)): stone(x,z,G,r,'#a39d92',seed=int(r*100))
        # the deck's own posts and rail, and a ladder down
        for x in (-4.0,-1.4,1.4,4.0): cyl(mat('#8a6a4a','bark',.95),.16,.19,2.4,(x,-1.35,3.9),seg=10)
        m=mat('#9a744c','bark',.95); [cyl(m,.075,.065,.95,(x,.40,4.22),seg=9) for x in (-4.3,-3.0,-1.7,1.7,3.0,4.3)]
        for a,b in ((-4.3,-1.7),(1.7,4.3)): [tube(mat('#e3cfa0','cord',.9),[(a,y,4.22),((3*a+b)/4,y-.07,4.22),((a+b)/2,y,4.22),((a+3*b)/4,y-.07,4.22),(b,y,4.22)],.028,6,4) for y in (.42,.78)]
        [rod(m,(s*.42,.10,4.35),(s*.52,-2.35,5.2),.055,8) for s in (-1,1)]; [rod(m,(-.46,-.2-.36*i,4.45+.125*i),(.46,-.2-.36*i,4.45+.125*i),.04,7) for i in range(6)]
    def land(G):
        farground('#6f9a50',16,60,-2.3); around(80,3,17,46,lambda x,z,q,i:gumtree(x,-2.4,z,7+3*q.random(),i,q.choice(('#7c9c62','#6b9060','#8dab70','#a2b87c')))); ringhill(56,11,2,2,3,'#6c9c86',.35); ringhill(100,24,4,1,5,'#93b4cc',.55); clouds(((-150,20,8),(-60,17,8),(-14,21,9),(30,16,7),(76,22,9),(130,18,8)))
    D.update(grain=lambda x,z:1-.6*sm(.35,.8,ns(x,z,.8,5)),bare='soil')
    D.update(stuff=stuff,land=land); return D
@home
def platypus(): # the bank of a still lake
    D=dict(sky=('#8ecbe8','#e8f5ee'),tile='grass',blades=1300,hide=DECK)
    sh=lambda x,z:sm(-.4,2.2,(np.asarray(x,float)-3.6)*.75+(4.5-np.asarray(z,float))*.35+.7*ns(x,z,.5)-.10*np.maximum(0,np.asarray(z,float)-9)+np.where(np.asarray(z,float)<-2.6,3,0))
    D['h']=lambda x,z:np.maximum(level(x,z,-.17,.10)-1.1*sh(x,z),WET)
    D['col']=lambda x,z:shore(blend(blend(lawn(x,z,L3('#7fa958'),L3('#95ba66'),L3('#6b974c')),L3('#c2a878'),path(x,z,.65)),L3('#8a7a55'),sm(.04,.3,sh(x,z))),None,level(x,z,-.17,.10)-1.1*sh(x,z),'#7fc0ae','#4f9f9c',x,z); D['green']=lambda x,z:around_path(x,z)*(1-under(x,z))*(1-sm(0,.06,sh(x,z)))
    def stuff(G):
        stair(G,'#a97b4f',-1.15,1.15,n=1); steps(G,'#b1aca2',0,.5)
        q=random.Random(4)
        for i in range(90):
            x,z=3+11*q.random(),-1+14*q.random(); k=float(sh(x,z))
            if .10<k<.5: h=.7+.8*q.random(); rod(mat('#7fa454',None,.8),(x,-.75,z),(x+.2*(q.random()-.5),-.6+h,z),.018,4); leaf2(mat('#8fb560',None,.8),(x,-.6,z),(.4*(q.random()-.5),1,.2),h*.9,.06); (cyl(mat('#7a4d2e',None,.9),.035,.035,.2,(x+.0,-.6+h,z),seg=7) if i%3==0 else None)
        for x,z,r in ((9.2,6.2,.34),(9.9,7.4,.27),(8.7,8.6,.3),(10.8,5.0,.32),(10.4,9.8,.3)): cyl(mat('#5f9a4c',None,.6),r,r,.02,(x,-.505,z),seg=18); bloom((x+.05,-.47,z),.13,'#ffb7d0',(0,1,.3),n=7)
        pier(G,'#b5895a',5.0,6.3,4.4,9.2,-.02)
        for x,z,r,f in ((-5.2,3.4,.62,'#ffffff'),(-6.2,5.0,.5,None),(-5.4,9.4,.5,'#ffd86b'),(-3.4,13,.5,None)): bush(x,z,G,r,'#6f9f50',60,f,.07)
        tree(-6.9,1.6,G,6.0,4,'#7c9c62'); [stone(x,z,G,r,'#9d9a92',seed=int(r*100)) for x,z,r in ((3.6,5.4,.34),(4.3,6.0,.22),(3.4,9.8,.3),(-3.4,6.2,.24),(-4.1,7.9,.16))]; flowers(G,46,('#ffffff','#ffd86b','#b7a6f0'),(-8,3,5.4,15))
        [fern(x,z,G,.6,'#5f9a48') for x,z in ((-4.3,4.9),(-7.0,7.0),(2.9,7.4),(-2.7,9.4))]; boat(8.4,2.6,G,'#3b7fa6',.35,1.05)
    def land(G):
        f=lambda c,a0,a1:farground(c,16,60,-.05,a0,a1); sheet(mat('#4f9f9c',rough=1),lambda u,v:(MID[0]+math.sin(-1.2+3.2*u)*(11+34*v),WET,MID[1]-math.cos(-1.2+3.2*u)*(11+34*v)),60,8,vary=0); f('#7fa958',1.9,TAU-1.1)
        ringhill(44,3,.8,2,8,'#6f9d56',.05,arc=(-1.4,2.2)); around(34,6,40,48,lambda x,z,q,i:gumtree(x,.6,z,6+3*q.random(),i+3,q.choice(('#7c9c62','#6b9060','#8dab70'))),(-1.3,2.1)); around(26,3,18,34,lambda x,z,q,i:gumtree(x,-.2,z,5+2.5*q.random(),i,q.choice(('#7c9c62','#8dab70'))),(2.1,TAU-1.3)); ringhill(80,16,3,1,5,'#8fbab0',.45); clouds(((-150,17,8),(-60,14,8),(-16,19,9),(30,13,8),(80,20,9),(130,16,8)))
    D.update(grain=lambda x,z:(1-path(x,z,.65))*(1-sm(.04,.2,sh(x,z))),bare='sand')
    D.update(stuff=stuff,land=land); return D
@home
def kookaburra(): # the open-air stage among the gums: benches of logs for whoever comes to laugh
    D=dict(sky=('#84c5e8','#eaf4ea'),tile='grass',blades=1700,hide=DECK); D['h']=lambda x,z:level(x,z)
    D['col']=lambda x,z:blend(blend(lawn(x,z,L3('#8aad5a'),L3('#a3bf6c'),L3('#72994a')),L3('#b58e5e'),np.maximum(path(x,z,.7),sm(.25,.9,ns(x,z,.7,4))*.55)),L3('#b58e5e'),0*x); D['green']=lambda x,z:around_path(x,z)*(1-under(x,z))*sm(.9,.4,ns(x,z,.7,4))
    def stuff(G):
        stair(G,'#c98f58',-1.15,1.15,n=1)
        def log(x,z,l,q,r=.2): y=at(x,z,G); d=Vector((math.cos(q),0,-math.sin(q)))*l/2; p=Vector((x,y+r+.10,z)); tube(mat('#9a744c','bark',.95),[p-d,p+d],r,12,1); [cyl(mat('#d9b07a','wood',.8),r*.93,r*.93,.02,p+d*s*1.004,(HP,0,0) if False else (0,-0+q,HP),seg=14) for s in (-1,1)]; [cyl(mat('#7d5c3e','bark',.95),.12,.13,.26,(x+d.x*s*.6,y+.08,z+d.z*s*.6),seg=8) for s in (-1,1)]
        log(-3.5,7.2,2.6,-.28); log(3.6,7.4,2.6,.28); log(-3.9,9.8,2.8,-.22); log(4.0,10.0,2.8,.22)
        tree(-6.6,2.6,G,6.6,2,'#7c9c62'); tree(7.0,1.8,G,7.0,5,'#8dab70'); tree(-7.6,8.4,G,5.4,8,'#a2b87c')
        P=[(-6.4,3.1,3.0),(-5.0,2.5,6.0),(-6.6,2.6,9.4),None,(6.7,3.1,2.6),(5.0,2.5,6.0),(6.8,2.6,9.4)]; W=mat('#3a2f28',None,.8)      # beside the stage, never across it
        for i in (1,2,5,6): x,_,z=P[i]; y=at(x,z,G); cyl(mat('#9a744c','bark',.95),.06,.05,2.7,(x,y+1.3,z),seg=8)
        for A,B in zip(P,P[1:]):
            if not A or not B: continue
            A,B=Vector(A),Vector(B); Q=[A+(B-A)*t-Vector((0,.55*4*t*(1-t),0)) for t in [i/8 for i in range(9)]]; tube(W,Q,.012,4,1)
            for i,p in enumerate(Q[1:-1]): plate(mat(('#d2323c','#ffd86b','#4f93c4','#fff6e4')[i%4],None,.8),[(-.13,0),(.13,0),(0,-.28)],.012,p,(0,-math.atan2(B.z-A.z,B.x-A.x),0))
        for x,z,r,f in ((-5.4,4.2,.55,'#ffb347'),(5.4,4.0,.55,'#ffb347'),(-6.4,11.4,.5,None),(6.6,10.8,.55,'#ffb347')): bush(x,z,G,r,'#7a9f50',60,f,.08)
        [fern(x,z,G,.6,'#6b9a48') for x,z in ((-4.6,5.4),(4.9,5.6),(-5.9,7.0),(6.3,7.6),(2.6,12.6))]; flowers(G,40,('#ffb347','#ffffff','#f7e08a'),(-7,7,5.4,15)); [stone(x,z,G,r,'#a69c8c',seed=int(r*100)) for x,z,r in ((-2.4,5.6,.2),(2.5,5.5,.17),(-2.0,12.0,.26))]
    def land(G): farground('#8aad5a',16,64); around(70,3,18,44,lambda x,z,q,i:gumtree(x,-.2,z,5.5+3*q.random(),i,q.choice(('#7c9c62','#8dab70','#a2b87c')))); ringhill(54,8,2,1,3,'#7fae86',.35); ringhill(90,19,3.5,1,5,'#9cc0cc',.5); clouds(((-150,18,8),(-60,15,8),(-14,20,9),(32,14,8),(80,21,9),(130,17,8)))
    D.update(grain=lambda x,z:1-np.maximum(path(x,z,.7),sm(.25,.9,ns(x,z,.7,4))*.55),bare='soil')
    D.update(stuff=stuff,land=land); return D
@home
def magpie(): # the museum's square: a red carpet between posts and ropes
    D=dict(sky=('#f0b48f','#ffeeda'),tile='cobble',tilesize=2.4,blades=0,hide=DECK); D['h']=lambda x,z:-.17+0*np.asarray(x,float)
    D['col']=lambda x,z:blend(blend(L3('#cbb6a4'),L3('#b9a08e'),sm(-.3,.9,ns(x,z,.5))),L3('#dccbb8'),sm(.05,.0,np.abs((np.hypot(np.asarray(x,float),np.asarray(z,float)-9)%2.4)-1.2)-.10)*.8); D['green']=lambda x,z:0*np.asarray(x,float)
    def stuff(G):
        rd=mat('#b3262e','knit',.95); stair(G,'#c9b8a8',-1.35,1.35,n=1); sheet(rd,lambda u,v:((.5-u)*1.7,-.02-.12*min(1,v*14)+.004*math.sin(v*60),4.0+13*v),4,60,uvs=(1.7,13),vary=0); [sheet(mat('#e6ab2e',None,.6),lambda u,v,s=s:(s*.825-.025*(2*u-1),-.014-.12*min(1,v*14)+.004*math.sin(v*60),4.0+13*v),1,60,vary=0) for s in (-1,1)]
        gd=mat('#e6ab2e',rough=.3,metal=.7)
        for s in (-1,1):
            Z=(5.0,7.2,9.4,11.6)
            for z in Z: lathe(gd,[(.17,0),(.17,.03),(.035,.06),(.03,.86),(.06,.90),(.065,.97),(0,1.02)],(s*1.35,-.17,z),seg=14)
            for a,b in zip(Z,Z[1:]): tube(mat('#b3262e','cord',.9),[(s*1.35,.72,a),(s*1.35,.50,a+.6),(s*1.35,.44,(a+b)/2),(s*1.35,.50,b-.6),(s*1.35,.72,b)],.034,7,4)
            x=s*4.4; [box(mat('#2F353D','plaster',.7),.78,.5,.78,(s*q,.08,z),r=.03) for q,z in ((3.1,5.0),(5.6,7.6),(5.6,11.4))]; [(ball(mat('#5f8f4a',None,.8),.42,(s*q,.78,z),u=14,v=9),tuft(mat('#6f9f50',None,.65),(s*q,.78,z),.46,80,.16,.08,up=.1)) for q,z in ((3.1,5.0),(5.6,7.6),(5.6,11.4))]
            for z,q in ((6.0,4.6),(10.2,4.4)): lathe(mat('#2F353D',None,.5),[(.16,0),(.13,.12),(.05,.2),(.04,2.3),(.08,2.36),(.02,2.42)],(s*q,-.17,z),seg=12); ball(mat('#fff0c4',glow=2.2),.17,(s*q,2.42,z),u=16,v=10); lathe(mat('#2F353D',None,.5),[(.19,0),(.02,.14)],(s*q,2.54,z),seg=12)
            bx=s*5.7; [box(mat('#b98a55','wood',.7),.12,.05,1.5,(bx+.16*k,.28,9.5),r=.01) for k in (-1,0,1)]; [box(mat('#2F353D',None,.6),.5,.42,.06,(bx,.06,9.5+q),r=.01) for q in (-.6,.6)]
        # the houses round the square
        r=random.Random(5); cols=('#c98a78','#d9a98a','#a98aa0','#e0b896','#b98f92')
        for s in (-1,1):
            for i in range(5): house_(s*(9.6+.3*r.random()),-1.5+3.4*i,3.2,5.0+1.6*r.random(),r.choice(cols),-s*HP,r)
    def land(G):
        r=random.Random(8); cols=('#c98a78','#d9a98a','#a98aa0','#e0b896','#b98f92')
        for d,n,h,hz in ((19,22,5.6,0),(29,28,8.0,.22),(44,34,12.5,.45)):
            for i in range(n): a=(i+.5)/n*TAU; w=TAU*d/n*.98; house_(MID[0]+math.sin(a)*d,MID[1]-math.cos(a)*d,w,h*(.75+.5*r.random()),mix(r.choice(cols),'#f7cda8',hz),-a,r)
        farground('#cbb6a4',16,50,-.1,g='plaster'); ringhill(100,20,3,1,5,'#d9a99a',.4,'#ffe2cf'); clouds(((-150,18,7),(-56,15,7),(-10,20,8),(36,15,7),(86,20,8),(130,17,7)),'#ffe9da')
    D.update(grain=lambda x,z:0*x,bare='cobble')
    D.update(stuff=stuff,land=land); return D
def house_(x,z,w,h,c,q,r):
    M_=T((x,-.17,z),(0,q,0)); wall=mat(c,'plaster',.9); box_M(wall,(w*.97,h,2.2),M_ @ Matrix.Translation((0,h/2,0)),r=0); R=mat(r.choice(('#8a5560','#7a5a78','#9c5a4c')),None,.8); p=M_ @ Matrix.Translation((0,h,0)); plate_M(R,[(-w*.54,0),(w*.54,0),(0,w*.42)],2.4,p); win=mat('#ffe2a0',glow=1.1); wd=mat('#fff3e4',None,.8)
    n=max(2,int(w/1.2))
    for v in range(int((h-.9)/1.35)):
        for u in range(n):
            y=1.9+v*1.35 if v else 1.5; X=(u-(n-1)/2)*w*.82/n; W_=.5
            if v==0 and u==n//2: box_M(mat('#6b4a3f','wood',.7),(.7,1.5,.06),M_ @ Matrix.Translation((X,.75,1.11)),r=.01); continue
            box_M(wd,(W_+.14,.86,.05),M_ @ Matrix.Translation((X,y,1.11)),r=0); box_M(win if r.random()>.35 else mat('#7d8aa0',None,.4),(W_,.72,.06),M_ @ Matrix.Translation((X,y,1.12)),r=0)
@home
def kangaroo(): # red earth, cushions of spinifex, a long fence
    D=dict(sky=('#5fb2ea','#ffeedd'),tile='sand',tilesize=2.6,blades=300,blade=[.30,.03],fade=lambda x,z:np.where((np.abs(x)<4.6)&(z>-3),sm(3.35,4.2,np.maximum(np.abs(x),z)),1),hide=lambda x,z:(np.abs(x)<3.2)&(z>-2.2)&(z<3.0))
    D['h']=lambda x,z:.03+.14*ns(x,z,.45,1)*sm(5,8,away(x,z))+.30*sm(4.7,5.6,np.abs(np.asarray(x,float)))*sm(-1.5,-3.2,z); D['col']=lambda x,z:blend(blend(L3('#c9764a'),L3('#b8623a'),sm(-.2,.9,ns(x,z,.6))),L3('#d99467'),path(x,z,.8,.7)*.8); D['green']=lambda x,z:sm(.5,.9,ns(x,z,1.1,3))*around_path(x,z,1.5)*sm(5,6,away(x,z)-1)
    def stuff(G):
        q=random.Random(4)
        for x,z,r in ((-5.2,4.6,.5),(-6.4,6.2,.62),(5.6,4.4,.55),(6.8,6.0,.45),(-3.2,7.6,.36),(3.4,8.0,.42),(-5.4,9.6,.55),(5.2,10.8,.6),(-2.4,11.8,.42),(2.2,12.6,.38),(-8.2,3.0,.5),(8.4,8.4,.55)): spike(x,z,G,r,q.choice(('#b3a755','#c2b565','#a09a4c')))
        for i,(x,z,r) in enumerate(((-2.7,5.6,.2),(-3.0,6.0,.12),(4.0,5.8,.34),(4.6,6.3,.2),(-6.9,8.2,.5),(-6.2,8.8,.28),(1.9,9.8,.18),(7.4,10.2,.55),(-3.9,13,.3))): stone(x,z,G,r,'#c98a66',.7,i)
        rails(G,[(-9.0,-2),(-9.0,1.2),(-8.8,4.6),(-8.2,8.0),(-7.2,11.2)],'#a5805c'); rails(G,[(9.4,-1),(9.3,2.4),(9.0,5.8),(8.4,9.4),(7.4,12.6)],'#a5805c')
        for i,(x,z) in enumerate(((3.1,5.1),)): [ring(mat('#30343b',None,.9),.30,.12,(x,at(x,z,G)+.12+.22*k,z),(HP,0,0),u=22,v=9) for k in range(2)]; tuft(mat('#8d9a4a',None,.8),(x,at(x,z,G)+.52,z),.24,34,.26,.05,up=1.2)
        tree(-7.4,.6,G,5.6,6,'#9aa05a','#e9dccb'); tree(8.2,.2,G,5.0,3,'#8d9a4a','#e9dccb'); flowers(G,16,('#e8574d','#ffd86b'),(-7,7,6,14),.3,.06)
        y=at(3.9,7,G); x=-4.3; z=7.0; y=at(x,z,G); rod(mat('#a5805c','bark',.9),(x,y,z),(x,y+1.3,z),.05,8); plate(mat('#f2c230','wood',.6),[(-.36,0),(0,-.36),(.36,0),(0,.36)],.04,(x,y+1.45,z+.05)); roo_sign(x,y+1.45,z+.08)
    def land(G):
        farground('#c4683c',16,140,-.05,g='red'); around(90,5,18,60,lambda x,z,q,i:ball(mat(q.choice(('#a9a24e','#8d9a4a','#b8b069')),'grass',.95),.5+.5*q.random(),(x,0,z),(1.2,.7,1),u=10,v=6)); around(12,9,26,50,lambda x,z,q,i:gumtree(x,-.2,z,5+2*q.random(),i,'#8d9a4a','#e9dccb'))
        for a,d,s in ((24,100,.72),(-46,105,.62),(118,100,.7),(-128,102,.75)): a=math.radians(a); x,z=math.sin(a)*d,4-math.cos(a)*d; lathe(mat(mix('#c4562f','#ffd9b5',.2),'soil',.95),[(17*s,-3),(15.5*s,3),(14*s,8),(12.8*s,10.5),(10*s,12),(0,12.6)],(x,5.5,z),seg=36,scl=(1.5,1.1,1),vary=0,sharp=0)
        ringhill(130,22,1.2,2,4,mix('#b5664a','#ffd9b5',.35),0,g=None); clouds(((-140,12,6),(-30,8,6),(40,12,7),(100,9,6)))
        w=Vector((-9,0,-22)); tw=mat('#8b94a1',rough=.5,metal=.6); [rod(tw,w+Vector((a*.9,0,b*.9)),w+Vector((a*.1,5.4,b*.1)),.07,5) for a in (-1,1) for b in (-1,1)]; [box(mat('#e3e7ec' if i%2 else '#c8552b',rough=.5),.34,1.1,.04,w+Vector((math.sin(i/14*TAU)*.95,5.6+math.cos(i/14*TAU)*.95,.4)),(0,.4,-i/14*TAU),r=0) for i in range(14)]
    D.update(grain=lambda x,z:0*x,bare='sand')
    D.update(stuff=stuff,land=land); return D
def roo_sign(x,y,z): d=mat('#23262d',None,.7); ball(d,.09,(x+.01,y-.02,z),(1.2,1,.2)); ball(d,.05,(x+.10,y+.12,z),(1,.8,.2)); rod(d,(x-.06,y-.04,z),(x-.2,y-.12,z),.014,5); rod(d,(x+.02,y-.08,z),(x+.08,y-.17,z),.016,5); rod(d,(x+.06,y+.04,z),(x+.10,y+.12,z),.03,5); [rod(d,(x+.09+.02*k,y+.14,z),(x+.08+.03*k,y+.21,z),.012,4) for k in (0,1)]
@home
def wallaby(): # a meadow of wattle
    D=dict(sky=('#7cc6f0','#e8f6ee'),tile='grass',blades=2000,hide=DECK); D['h']=lambda x,z:level(x,z,FLOOR,.12)
    D['col']=lambda x,z:blend(lawn(x,z,L3('#8fbd58'),L3('#a8cd6a'),L3('#79aa4b')),L3('#d9c39a'),path(x,z,.62)); D['green']=lambda x,z:around_path(x,z)*(1-under(x,z,3.8,3.9))
    def stuff(G):
        steps(G,'#d9cbb0',0,.5,z0=4.6)
        for x,z,h,k in ((-6.2,2.2,3.6,3),(6.6,1.4,4.0,5),(-7.2,8.2,3.0,7),(7.4,8.8,3.2,9)):
            y=at(x,z,G); q=random.Random(k); tube(mat('#7d6248','bark',.95),[(x,y-.1,z),(x+.1,y+h*.35,z),(x,y+h*.6,z)],lambda t:.10-.04*t,8,3)
            for i in range(6):
                a=i*TAU/5; c=Vector((x+math.cos(a)*h*.22*(i<5),y+h*(.66+.12*q.random()+.1*(i==5)),z+math.sin(a)*h*.22*(i<5))); ball(mat('#5f8f42',None,.9),h*.135,c,(1,.8,1),u=9,v=6,vary=0); W_=[mat(c_,None,.8) for c_ in ('#ffd23f','#f7b81c','#ffe066')]; lv=[mat(c_,None,.65) for c_ in ('#7fae52','#6f9f45','#90bd60')]
                for j in range(60): t=(j+.5)/60; e=math.acos(1-2*t); b_=j*2.4; d=Vector((math.cos(b_)*math.sin(e),math.cos(e),math.sin(b_)*math.sin(e))); leaf2(lv[j%3],c+Vector((d.x,d.y*.8,d.z))*h*.125,d+Vector((q.random()-.5,q.random()-.2,q.random()-.5))*.9,.40,.135,vary=.25)
                for j in range(10):      # its blossoms grow in clusters
                    t=(j+.5)/10; e=math.acos(1-1.7*t); b_=j*2.4+i; d=Vector((math.cos(b_)*math.sin(e),math.cos(e)*.8,math.sin(b_)*math.sin(e))); [ball(W_[(j+n_)%3],.050+.030*q.random(),c+d*h*.185+Vector((q.random()-.5,q.random()-.5,q.random()-.5))*.21,u=6,v=3) for n_ in range(4)]
        fence(G,[(-8.6,0),(-8.4,3.4)],'#ffffff'); fence(G,[(8.6,0),(8.5,3.4),(8.0,6.4)],'#ffffff')
        for x,z,r,f in ((-5.0,4.2,.55,'#ffd23f'),(5.0,4.0,.55,'#ffd23f'),(-5.6,10.6,.5,'#ffffff'),(5.8,11.2,.5,'#ffd23f')): bush(x,z,G,r,'#7fae52',60,f,.07)
        flowers(G,72,('#ffd23f','#ffffff','#ffb703','#ffd23f'),(-8,8,4.8,15),.28,.065); [stone(x,z,G,r,'#b5ada0',seed=int(r*100)) for x,z,r in ((-2.7,6.4,.2),(3.0,7.6,.24),(2.4,11,.2))]
    def land(G): farground('#8fbd58',16,64); around(40,3,18,40,lambda x,z,q,i:round_tree(x,z,-.2,3+2*q.random(),q.choice(('#86b35a','#d9b93a','#7ba84f')),i)); ringhill(46,6.5,1.6,1,3,'#8cc665',.12); ringhill(82,16,3,1,5,'#a9d57e',.35); clouds(((-150,17,8),(-60,14,8),(-16,19,9),(30,13,7),(74,20,9),(130,15,8)))
    D.update(grain=lambda x,z:1-path(x,z,.62),bare='sand')
    D.update(stuff=stuff,land=land); return D
