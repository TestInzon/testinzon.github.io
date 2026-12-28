"""real_bits.py: the fifteen places as they really are in 13 Pages (npz dumped from tools/blender: the hall of temple.py, the small
houses of worldmap.py, the cars, the engine ...), and the keepsakes that are drawn from them. Each is held beside the real one (beside.py)."""
from keepsakes import *
import keepsakes as K, numpy as np
NPZ=os.path.expanduser('~/w/real/npz/')
def real(name,pos=(0,0,0),rot=(0,0,0),scl=1,keep=None,bend=None,re={},look=None,steps=12,glow=2.0):
    """a thing of ours, poured in its own colours. keep(centre, colour) leaves faces out; bend(V) shapes it; re recolours; look(hex, stuff) -> material"""
    d=np.load(NPZ+name+'.npz'); V=d['V'].copy(); F=d['F']; C=d['C']; S=d['G']; hx=['#%02x%02x%02x'%tuple(int(round(min(255,round(v*255/steps)*steps))) for v in c) for c in C] if steps>1 else ['#%02x%02x%02x'%tuple(int(round(v*255)) for v in c) for c in C]
    if keep is not None: ce=V[F].mean(1); k=[bool(keep(ce[i],hx[i])) for i in range(len(F))]; F=F[k]; S=S[k]; hx=[h for h,q in zip(hx,k) if q]
    if bend is not None: V=bend(V)
    by={}
    for i,(f,h,s) in enumerate(zip(F,hx,S)): by.setdefault((re.get(h,h),int(s)),[]).append(f)
    M=T(pos,rot,scl)
    for (h,s),L in by.items():
        bm=bmesh.new(); at_={}; 
        for f in L:
            q=[at_.get(tuple(np.round(V[i],4))) or at_.setdefault(tuple(np.round(V[i],4)),bm.verts.new(V[i])) for i in f]
            if len(set(q))==3:
                try: bm.faces.new(q)
                except ValueError: pass
        bm.normal_update(); E=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>.62]; bmesh.ops.split_edges(bm,edges=E)
        m=(look and look(h,s)) or (mat(h,None,.6,glow=glow) if s==1 else mat(h,None,.3,metal=.75) if s==2 else mat(h,None,.4,coat=.3) if s==3 else mat(h,None,.7)); kit_pour(bm,m,M)
TREES=[300,1.]
def moving(name,pivot): pass      # what turns or swings by itself when touched: keepshop.py keeps it apart, in a picture it is all one
def still(): pass
def kit_pour(bm,m,M): K._pour(bm,m,M,vary=0)
# ---- 15 the Mountain: our own hall, the white tree with its twelve fruits, the falls ----
FRUIT=['#c5295c','#77c1df','#f7d147','#20237a','#65af48','#da6a34','#3b65a2','#98c6b6','#721d81','#d89735','#48a0e3','#429457']
HANG=[[-1.55,6.75],[0.1,7.25],[1.75,6.7],[-3.15,5.35],[-1.5,5.2],[0.2,5.75],[1.85,5.15],[3.3,5.3],[-2.45,3.95],[-0.8,3.85],[0.95,3.9],[2.6,3.95]]
BALLS=[[0,5.5,-.5,2.2],[-2.2,4.7,-.3,1.65],[2.3,4.7,-.3,1.65],[-1.2,6.5,-.4,1.5],[1.3,6.45,-.4,1.5],[0,7.3,-.6,1.25],[-3.4,4.35,-.4,1.1],[3.5,4.4,-.4,1.1],[-1.6,3.95,.3,1.05],[1.7,3.95,.3,1.05],[0,4.4,.6,1.25],[-2.7,5.7,-.5,1.1],[2.8,5.7,-.5,1.1],[0,5.9,.7,1.2],[-1.9,5.4,.6,1.0],[1.95,5.35,.6,1.0]]
def lifetree(pos,s,rot=0,fr=.47):
    """the balls of mountain-top.js, whitish leaves, twelve fruits each of its own colour"""
    bk=mat('#e0b487','bark',.95); q=random.Random(5); lv=[mat(c,None,.85) for c in ('#ffffff','#f3faf6','#e6f2ee')]; skin=lambda x,y:max([b[2]+math.sqrt(v) for b in BALLS for v in [b[3]**2-(x-b[0])**2-((y-b[1])/.86)**2] if v>0] or [0])
    with at(pos,(0,rot,0),s):
        tube(bk,[(0,-.2,0),(.1,1.2,0),(-.05,2.6,0),(0,4.4,-.2)],lambda t:.78-.36*t,12,5)
        for a in range(6): A=a/6*TAU+.4; tube(bk,[(0,.45,0),(math.cos(A)*.7,.16,math.sin(A)*.7),(math.cos(A)*1.35,-.1,math.sin(A)*1.35)],lambda t:.26-.18*t,7,4)
        for dx,dy,dz in ((-2.2,4.7,0),(2.3,4.7,0),(-1.2,6.2,-.3),(1.3,6.2,-.3)): tube(bk,[(0,2.3,0),(dx*.45,2.9+(dy-3)*.35,dz),(dx,dy,dz)],lambda t:.30-.16*t,8,5)
        with rough(.16,1.6,3):
            for i,(x,y,z,r) in enumerate(BALLS): ball(lv[i%3],r,(x,y,z),(1,.86,1),u=22,v=15,vary=.02)
        for (x,y),c in zip(HANG,FRUIT): z=skin(x,y)+.12; ball(mat(c,None,.3,coat=.5),fr,(x,y,z),u=14,v=10,vary=0); rod(bk,(x,y+fr*.8,z),(x,y+fr*1.5,z-.05),.06,5)
def flags(s,hx=6.45,y=15.62,fz=4.15):
    fl=mat('#6cc4f4','linen',.8); gd=mat('#e9b23c',None,.35,metal=.5)
    for sx in (-1,1):
        rod(gd,(sx*hx,13.2,fz),(sx*hx,16.6,fz),.10,6)
        f=lambda u,v,z=0:(sx*hx+.1+u*3.0,y+.7-v*1.5+.10*math.sin(u*5),fz+.22*math.sin(u*5.5)*u+z); sheet(fl,lambda u,v:f(u,v),12,4,vary=0); tube(gd,[f(1,v/4) for v in range(5)],.09,5,1); [tube(gd,[f(u/8,k) for u in range(9)],.07,5,1) for k in (0,1)]
def hall(pos,s,rot=0):
    """temple.py itself, as light as a keepsake needs it"""
    st=lambda h,g:None if g else mat(h,None,.75)
    with at(pos,(0,rot,0),s): real('temple',steps=1,look=lambda h,g:mat(h,None,.6,glow=1.1) if g==1 else mat('#f0b840',None,.30,metal=.72) if g==2 else mat('#3f86c6',None,.4,coat=.35) if g==3 else mat(h,None,.6) if g==4 else mat(dict([('#ece6da','#fbf7ee'),('#d9ccb4','#ddd0b8'),('#e6dcc8','#efe6d4')]).get(h,h),None,.75)); flags(s)
def mountain():
    disc(mat('#7dbb52','grass',.95),.93,0,.05); H=.95; TR=.575; CZ=-.10
    def rad(y,a): t=max(0,min(1,y/H)); f=(1-t)**.4; fr=max(0,-math.sin(a)); base=TR+(.885-TR)*(1-t)**1.8-.17*fr**6*(1-t)**2.2; return max(.05,(base if t<1 else TR)*(1+.07*f*noise.noise((math.cos(a)*1.6+3,y*1.7,math.sin(a)*1.6))+.05*f*noise.noise((math.cos(a)*4,y*3,math.sin(a)*4+2))))
    on=lambda A,y,o=0:Vector((math.cos(-A)*(rad(y,A)+o),.03+y,CZ*0+math.sin(-A)*(rad(y,A)+o)))
    m=fade([(0,'#6fb04a'),(.34,'#83c058'),(.44,'#a3cf84'),(.50,'#dcebee'),(.75,'#eef5fa'),(1,'#ffffff')],0,H,'plaster',.9); sheet(m,lambda a,b:tuple(on(a*TAU,b*H)),80,40,vary=0)
    sn=mat('#ffffff',None,.9); lathe(sn,[(TR*1.0,H-.03),(TR*1.03,H+.0),(TR*1.0,H+.035),(TR*.9,H+.045),(0,H+.045)],(0,.02,0),seg=56,vary=0); top=H+.065
    # the narrow road up, once round
    sand=mat('#f0d59a','sand',.95); n=90; A0=-HP+.75
    road=lambda t:(A0+t*1.40*TAU,.05+(H-.07)*t**.95)
    bm=bmesh.new(); L=[]
    for i in range(n+1): A,y=road(i/n); L.append([bm.verts.new(p) for p in (on(A,y-.055,-.012),on(A,y-.012,.045),on(A,y,.047),on(A,y+.012,-.03))])
    for P,Q in zip(L,L[1:]):
        for j in range(3): bm.faces.new((P[j],P[j+1],Q[j+1],Q[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,sand,vary=0)
    # the river: from the pool before the steps, white falls over rock with a turquoise pool on every step, a lake at the foot
    tq=mat('#2fb1c6',None,.08,coat=1); fo=mat('#ffffff',None,.55); rk=mat('#cfc4ae','stone',.95); q=random.Random(4); ra=lambda t:-HP-.10+.16*(1-t); ST_=[(H+.0,.0),(.62,.62),(.33,.33)]
    lev=[H+.012,.62,.31,.045]
    for i in range(3):
        y1,y0=lev[i],lev[i+1]; A=ra((y1+y0)/2/H); a=on(A,min(H-.001,y1),.015); b=on(A,max(.02,y0),.03); w=.070+.022*i
        P=[(a+Vector((0,.02,-.05))),a+Vector((0,.018,.012)),Vector((a.x*.75+b.x*.25,y1-.05,a.z+.05)),Vector((a.x*.4+b.x*.6,(y0+y1)/2,max(a.z+.055,(a.z+b.z)/2+.03))),Vector((b.x,y0+.035,max(b.z,a.z+.06)))]; P=soft(P,5)
        for k in (-1,1): 
            with rough(.022,16,i+k): [ball(rk,.036+.022*q.random(),p+Vector((k*(w+.018+.022*q.random()),-.012,-.022)),(1.1,1.0,.8),(q.random()*3,q.random()*3,0),u=9,v=6,vary=.10) for p in P[::2]]
        for j in range(7): u=(j/6-.5)*2*w*.86; tube(fo if j%2==0 else mat('#d8f3f7',None,.4),[p+Vector((u*(1+.25*(k/len(P)))+.006*math.sin(k*.9+j*2),0,.010*math.sin(j*1.7+k*.35))) for k,p in enumerate(P)],.0165+.004*(j%2),7,1,vary=0)
        e=P[-1]
        for j in range(11): ball(fo,.022+.018*q.random(),(e.x+(q.random()-.5)*2.5*w,y0+.022+.02*q.random(),e.z+.012+.035*q.random()),u=9,v=6,vary=0)
        if i<2: patch(tq,e.x,e.z+.035,w*1.45,.075,y0+.018,.02,seed=i+2); [ball(rk,.032+.016*q.random(),(e.x+math.cos(t)*w*1.5,y0+.005,e.z+.035+math.sin(t)*.082),(1.2,.8,1),u=9,v=7,vary=.1) for t in (.1,.7,1.4,2.0,2.7,3.05)]
        else: LK=(e.x,min(.745,e.z+.06))
    patch(mat('#f0dca8','sand',.95),LK[0]-.03,LK[1]+.0,.36,.165,.052,.012,seed=6); patch(tq,LK[0]-.03,LK[1]+.0,.31,.13,.058,.014,seed=6)
    # white trees above, green ones below
    g1=[mat(c,None,.85) for c in ('#4f9648','#5fa653','#438a44')]; g2=[mat(c,None,.9) for c in ('#ffffff','#e9f3f4','#dcebee')]; tk=mat('#7a5238',None,.9); k=0; rt=[road(j/n) for j in range(n+1)]; q=random.Random(12)
    for i in range(1100):
        y=.03+q.random()**1.15*(H-.13); A=q.random()*TAU; da=lambda a,b:abs(((a-b+math.pi)%TAU)-math.pi)
        if min([abs(y-yy) if y>yy-.02 else max(0,yy-y-.10) for a,yy in rt if da(A,a)<.07] or [9])<.06 or da(A,ra(y/H))*rad(y,A)<.20+.10*(y<.2): continue
        p=on(A,y,-.015); s=(1.0+.45*q.random())*TREES[1]; wt=y/H>.42+.09*q.random(); m1=g2[q.randrange(3)] if wt else g1[i%3]; k+=1; s*=.86 if wt else 1
        if i%3 or wt: ball(m1,.050*s,(p.x,p.y+.055*s,p.z),(1,.95,1),u=9,v=6,vary=.08); rod(tk,p,p+Vector((0,.03,0)),.010,4)
        else: lathe(m1,[(.045*s,.01),(.032*s,.055*s),(.008,.13*s),(0,.135*s)],p,seg=8,vary=.08)
        if k>TREES[0]: break
    # on top: the hall, wide enough to be read, the pool before its steps, the tree of life beside it
    S=.0525; hx,hz=.10,-.16
    hall((hx,top-.005,hz),S,-.02); lifetree((-.40,top-.01,.31),.074,.05)
    px,pz=on(ra(1),H).x+.0,TR-.105; patch(tq,px,pz,.105,.075,top-.004,.014,seed=2); ring(mat('#fbf7ee',None,.7),1,.13,(px,top+.004,pz),(HP,0,0),(.115,.082,.10),u=36,v=8)
    # two white birds that rest: one on the tree, one by the lake
    dove((.50,top+.075,.33),(-.05,-.55,0),.52); rough_stone=ball(rk,.06,(.50,top+.0,.32),(1.1,.75,1),u=14,v=10); dove((LK[0]+.40,.165,LK[1]-.02),(-.05,-.9,.0),.50); ball(rk,.07,(LK[0]+.40,.07,LK[1]-.03),(1.1,.8,1),u=14,v=10)
def swap(**k):
    for i,e in enumerate(K.SET): K.SET[i]=(*e[:4],k.get(e[0],e[4]))
swap(mountain=mountain)
# ---- 1 the village square: its own clock tower, the bell large in the open top, the fountain with the golden 13 ----
def bell():
    st=mat('#dccdbc','stone',.85); disc(st,.93,0,.05); q=random.Random(3)
    for r,n in ((.8,26),(.62,20),(.44,14)):
        for i in range(n): a=(i+.5*(r==.62))/n*TAU; box(mat(('#cbbca9','#e2d6c6','#c0b1a0')[i%3],'stone',.85),r*TAU/n-.02,.05,.16,(math.cos(a)*r,.045,math.sin(a)*r),(0,HP-a,0),r=.02,seg=2,vary=.08)
    def shape(V): # the open top taller and wider, so that the bell can be seen
        V=V.copy(); y=V[:,1]; f=np.abs(V[:,2])<1.75; k=np.where(f,np.interp(y,[6.9,7.3,9.0,9.3,13],[1,1.30,1.30,1.34,1.2]),1); V[:,0]*=k; V[:,2]*=k; V[:,1]=np.where(f,np.interp(y,[0,6.9,7.2,8.9,9.05,14.3],[0,5.9,6.3,9.2,9.4,14.2]),y); return V
    S=.130
    with at((-.20,.05,.02),(0,.10,0),S):
        real('chapel',bend=shape); moving('bell',(0,8.9,0)); b=mat('#eeb040',None,.24,metal=.9); y=6.55
        lathe(b,[p.to_tuple()[:2] for p in soft([(0,1.95,0),(.35,1.92,0),(.55,1.75,0),(.66,1.3,0),(.78,.6,0),(1.0,.12,0),(1.16,-.05,0),(1.08,-.08,0),(.8,.1,0)],4)],(0,y,0),seg=40,vary=0,sharp=0); [ring(b,r,.05,(0,y+h,0),(HP,0,0),u=40,v=6,vary=0) for h,r in ((.32,.93),(1.45,.65))]; ball(b,.24,(0,y-.12,0)); cyl(mat('#8a5a2a',None,.5),.12,.12,.9,(0,y+2.3,0)); still()
    with at((.47,.05,.40),(0,-.1,0),.125): real('fountain')
    for i,(x,z,c) in enumerate([(-.72,.42,'#f28fb0'),(-.62,.52,'#fff3d6'),(-.78,.30,'#f7c04a'),(-.50,.60,'#e8665a'),(.02,.74,'#f28fb0'),(.72,-.18,'#fff3d6'),(.80,-.05,'#f28fb0'),(.68,-.32,'#f7c04a')]): flower(x,z,c,1.05)
# ---- 2 harvest: the white windmill on its hill, and the cart one fills ----
_cart=K.cart
def wheat(x0,x1,z0,z1,n,h=.24,y=lambda x,z:.05,seed=3):
    q=random.Random(seed); st=mat('#dcb34a',None,.8); hd=mat('#f0cb62',None,.75)
    for i in range(n):
        x,z=x0+(x1-x0)*q.random(),z0+(z1-z0)*q.random()
        if math.hypot(x,z)>.90: continue
        Y=y(x,z); e=(x+.03*(q.random()-.5),Y+h*(.85+.3*q.random()),z+.03*(q.random()-.5)); rod(st,(x,Y-.02,z),e,.006,4); ball(hd,.022,e,(.75,2.0,.75),u=6,v=5,vary=.1)
def cart():
    g=mat('#8ec25a','grass',.95); disc(g,.93,0,.05); K.grass(50,.88,keep=lambda x,z:z>.1 and abs(x)>.5,seed=8); hx,hz=.24,-.36
    with rough(.02,2,2): ball(g,.60,(hx,-.02,hz),(1,.50,.88),cut=0,u=44,v=20,vary=0)
    with at((hx,.265,hz),(0,-.18,0),.128): 
        sail=lambda c,h:c[2]>2.68 and h in ('#f3e8d2','#8a6644'); real('mill',re={h:'#c9452f' for h in ('#8d5a3c',)},steps=1,keep=lambda c,h:not sail(c,h)); moving('sails',(0,7.75,2.8)); real('mill',steps=1,keep=sail); still()
    hill=lambda x,z:max(.05,-.03+.30*math.sqrt(max(0,1-((x-hx)/.60)**2-((z-hz)/.53)**2)))
    wheat(-.86,-.26,-.70,-.12,70,.25,hill); wheat(.56,.92,-.34,.30,130,.26,hill,7)
    with at((-.10,.0,.30),(0,.0,0),.74): K.cart_only()
# ---- 3 the circuit: the real gate with its three lamps, the big wheel, one of our cars over the line ----
def circuit():
    disc(mat('#7fbf55','grass',.95),.93,0,.05); K.grass(40,.88,keep=lambda x,z:abs(x)>.66,seed=2,h=.08); tr=mat('#464b57','stone',.9); half=lambda x:math.sqrt(max(0,.925**2-x*x)); XS=[-.46+i*.92/16 for i in range(17)]; plate(tr,[(x,-half(x)) for x in XS]+[(x,half(x)) for x in XS[::-1]],.03,(0,.053,0),(-HP,0,0))
    wl=mat('#fbfbf7',None,.6); KK=[mat('#16181d',None,.6),wl]
    for s in (-1,1):
        for i in range(10): box(mat(('#e8414f','#fbfbf7')[i%2],None,.6),.07,.045,.155,(s*.495,.07,-.72+.16*i),r=.012)
        box(wl,.016,.006,1.56,(s*.43,.071,0),r=0)
    for i in range(9):
        for j in range(3): box(KK[(i+j)%2],.091,.008,.091,(-.364+.091*i,.071,-.18+.091*j),r=0,vary=0)
    for i in (-1,1): box(wl,.02,.006,.16,(0,.071,.55*i+.12),r=0)
    with at((.10,.05,-.50),(0,.30,0),.222): real('wheel',steps=1,keep=lambda c,h:h=='#5f6f86'); moving('wheel',(0,4.3,0)); real('wheel',steps=1,keep=lambda c,h:h!='#5f6f86'); still()
    with at((-.70,.05,-.32),(0,.3,0),.155): real('tent',re={'#fff6e2':'#fff6e2'},steps=1)
    with at((.74,.05,-.30),(0,.1,0),.140): real('tentb',steps=1,re={'#3f8fd4':'#f2b32e'})
    gz=-.02; dk=mat('#39424f',None,.5,metal=.3)
    for s in (-1,1):
        for i in range(8): box(mat(('#fbfbf7','#e8414f')[i%2],None,.45,coat=.3),.085,.118,.085,(s*.60,.108+.118*i,gz),r=.006)
    by=.98; [rod_box(dk,(-.66,by+k*.055,gz),(.66,by+k*.055,gz),.02,.02) for k in (-1,1)]; [rod(dk,(-.63+.105*i,by-.055*(1 if i%2 else -1),gz),(-.525+.105*i,by+.055*(1 if i%2 else -1),gz),.008,5) for i in range(12)]
    box_M2(mat('#171b25',None,.4,coat=.3),(.46,.17,.08),T((0,by-.03,gz+.045)),r=.035); [cyl(mat('#5df08a',None,.3,glow=2.4),.052,.052,.02,(x,by-.03,gz+.088),(HP,0,0),seg=22) for x in (-.142,0,.142)]
    with at((.02,.068,.42),(0,-HP+.42,0),.185): real('car-koki')
# ---- 4 the beach: the red and white lighthouse, the wave, the letter ----
_wave=K.wave
def wave():
    with at((0,0,0)): disc(mat('#f0d9a4','sand',.95),.93,0,.05)
    sea=mat('#35b8c9',None,.12,coat=.9); sh=lambda x:.10+.05*math.sin(x*5); XS=[-.86+i*1.72/30 for i in range(31)]; plate(sea,[(x,math.sqrt(max(0,.905**2-x*x))) for x in XS]+[(x,-sh(x)) for x in XS[::-1]],.03,(0,.062,0),(-HP,0,0),vary=0)
    fo=mat('#ffffff',None,.8); q=random.Random(3); [ball(fo,.024+.016*q.random(),(x+.02*q.random(),.075,sh(x)+.02*q.random()),(1.3,.5,1),u=8,v=5,vary=0) for x in [-.84+1.68*i/44 for i in range(45)]]
    rk=mat('#8f8a86','stone',.95)
    with rough(.05,5,3): [ball(rk,r,(x,.05,z),(1.1,.8,1),(0,x*9,0),u=16,v=11,vary=.12) for x,z,r in ((-.46,-.34,.27),(-.72,-.22,.14),(-.22,-.24,.14),(-.52,-.08,.12),(-.70,-.46,.13),(-.30,-.56,.15))]
    with at((-.46,.235,-.34),(0,.2,0),.212): real('light',steps=1)
    with at((.34,.03,-.22),(0,-.10,0),.60): K.wave_only()
    with at((-.10,-.0,.0),(0,0,0),1): K.letter()
    pw=mat('#e9e2d6',None,.6); X,Z=.60,.44
    with at((X,.05,Z),(.10,0,-.12)):
        rod(pw,(0,0,0),(0,.44,0),.012,6)
        for k in range(10): a,b=k/10*TAU,(k+1)/10*TAU; c=mat(('#3f8fd4','#fff6e2')[k%2],'linen',.8); sheet(c,lambda u,v,a=a,b=b:(math.cos(a+(b-a)*u)*.26*v,.47-.12*v**1.5,math.sin(a+(b-a)*u)*.26*v),3,5,vary=0)
        ball(pw,.018,(0,.475,0))
# ---- 5 the outback: the great red rock, its waterhole, the tracks to it ----
_out=K.outback
def outback():
    disc(mat('#d0673a','red',.95),.93,0,.05); q=random.Random(5)
    def rock(u,v):
        a=u*TAU; t=v; w=(1-t**3.4)**(1/2.6); g=1+.050*math.sin(a*15+.6*math.sin(a*3))*(1-t**4)*(1 if t>.02 else 1); n=1+.10*noise.noise((math.cos(a)*1.4,t*1.2,math.sin(a)*1.4+4)); X=.70*w*g*n; Z=.38*w*g*n; h=.74*(1+(1-t**6)*(.10*math.cos(a-.5)+.05*noise.noise((math.cos(a)*2,3,math.sin(a)*2)))); return (math.cos(-a)*X+.07,.04+h*t,math.sin(-a)*Z-.36)
    sheet(fade([(0,'#8f3d22'),(.35,'#a84a29'),(.8,'#b95934'),(1,'#c4683f')],0,.85,'stone',.95),rock,150,30,vary=0)
    m=mat('#b8552e','red',.95)
    with rough(.05,5,9): [ball(m,r,(x,.05,z),(1.1,.75,1),u=16,v=11,vary=.12) for x,z,r in ((-.74,.12,.09),(.74,.06,.10),(.62,.14,.06),(-.62,.20,.06),(.40,-.02,.07))]
    X,Z=-.12,.36; patch(mat('#a84a2a','red',.95),X,Z,.46,.27,.055,.02,n=40,seed=2); patch(mat('#8f7a4a',None,.9),X,Z,.41,.235,.062,.02,n=40,seed=2); patch(mat('#2f9fc4',None,.05,coat=1),X,Z,.37,.205,.070,.02,n=40,seed=2); [ring(mat('#8fdcec',None,.15,coat=.6),r,.006,(X+.02,.083,Z),(HP,0,0),(1,.56,1),u=44,v=5,vary=0) for r in (.15,.25)]
    G_=[mat(c,None,.8) for c in ('#b9b05a','#d6c97a','#a9a24e')]
    for x,z,n,h in ((-.60,.42,18,.13),(.36,.22,16,.12),(.78,-.16,16,.13),(-.86,.02,14,.12),(-.30,.10,12,.10),(.10,.74,14,.11)):
        for i in range(n): a=q.random()*TAU; leaf(G_[i%3],(x,.05,z),(math.cos(a)*.8,.9,math.sin(a)*.8),h*(.8+.5*q.random()),.016,.2,q.random()*3)
    # a white gum with its flat crown
    bk=mat('#efe6da','bark',.9); gx,gz=-.68,-.02; tube(bk,[(gx,.02,gz),(gx+.03,.35,gz),(gx-.02,.66,gz),(gx+.02,.92,gz)],lambda t:.045-.02*t,9,4); [tube(bk,[(gx,.60,gz),(gx+dx*.5,.80,gz+dz*.5),(gx+dx,.98,gz+dz)],.018,6,3) for dx,dz in ((.20,.05),(-.17,.06),(.05,-.14))]
    L_=[mat(c,None,.85) for c in ('#7f9450','#93a75f','#6f8546')]
    for i in range(20): a=i*2.4; r=.24*math.sqrt((i+.5)/20); ball(L_[i%3],.10*(.8+.4*q.random()),(gx+math.cos(a)*r*1.15,1.02+.05*math.cos(a*3)-.35*r*r,gz+math.sin(a)*r*.9),(1.15,.62,1),u=11,v=8,vary=.06)
    dk=mat('#7a3018',None,.95)
    for t in (0,.25,.5,.75,1):
        x,z=.80-.50*t,.34+.18*math.sin(t*2.2)+.06*t; 
        for sg in (-1,1): patch(dk,x,z+sg*.036,.054,.019,.056,.010,rot=-.1,n=14,wob_=0)
# ---- 6 the camp: the fire with its own frame and pot, a lit tent behind ----
def camp():
    disc(mat('#4f7f4a','grass',.95),.93,0,.05); patch(mat('#6a5140','soil',.95),0,.22,.56,.46,.055,.02,seed=4); K.grass(60,.9,('#5b9148','#6fa653','#4b7f40'),keep=lambda x,z:math.hypot(x,z-.2)>.62,seed=9,h=.1)
    ex=lambda c,h:abs(c[0])<1.82 and h not in ('#e9e2d2','#e8e0d0')
    def sq(V): V=V.copy(); V[:,2]*=.62; return V
    with at((-.06,.05,-.44),(0,.22,0),.42): real('camptent',keep=ex,bend=sq,steps=1,glow=1.1)
    with at((0,.0,.20),(0,0,0),.86): K.camp_fire()
# ---- 7 the bridge ----
def bridge():
    K.bridge_real()
# ---- 8 the night city: its pink ball tower, dark houses with lit windows, the tiles that play ----
def city():
    disc(mat('#2a2645',None,.5,coat=.12),.93,0,.05); q=random.Random(9); dk=[mat(c,None,.6) for c in ('#39365f','#2f3a66','#453a6b')]; W_=[mat(c,None,.5,glow=1.6) for c in ('#ffd36b','#ffe9a8','#fff6d8')]; ed=[mat(c,None,.3,glow=2) for c in ('#ffd36b','#66e0ff','#ff6fc0')]
    for i,(x,z,w,h) in enumerate(((-.62,-.34,.27,1.02),(-.33,-.58,.27,1.30),(.50,-.42,.28,1.16),(.20,-.68,.24,.86),(.74,-.14,.22,.70),(-.80,-.04,.18,.56))):
        box(dk[i%3],w,h,w,(x,.05+h/2,z),r=.008); [box(ed[i%3],w+.012,.014,.012,(x,.05+h+.002,z+s*w/2),r=0) or box(ed[i%3],.012,.014,w+.012,(x+s*w/2,.05+h+.002,z),r=0) for s in (-1,1)]
        nx=max(3,int(w/.075)); ny=int(h/.10)
        for a in range(nx):
            for b in range(ny):
                for f in (0,1,2):
                    if q.random()<.66: o=(a-(nx-1)/2)*w/nx; y=.05+.07+b*.10; p=((x+o,y,z+w/2) if f==0 else (x+w/2,y,z+o) if f==1 else (x-w/2,y,z+o)); box(W_[q.randrange(3)],*((.036,.052,.008) if f==0 else (.008,.052,.036)),p,r=0,vary=0)
    X,Z=-.02,-.24; li=mat('#b9b4e6',None,.35,coat=.4); [rod(li,(X+math.cos(a)*.085,.04,Z+math.sin(a)*.085),(X+math.cos(a)*.045,1.50,Z+math.sin(a)*.045),.024,8) for a in (.5,2.1,3.7,5.3)]; [ring(mat('#66e0ff',None,.3,glow=2.2),r,.012,(X,y,Z),(HP,0,0),u=24,v=6) for y,r in ((.55,.085),(1.0,.072),(1.35,.062))]
    pk,ye,wh=mat('#ff5fb4',None,.35,coat=.5,glow=.55),mat('#ffd24a',None,.35,glow=.8),mat('#fff3fb',None,.35,glow=.6); y=1.62; R=.27
    lathe(pk,[(math.sin(t)*R,-math.cos(t)*R*.80) for t in [math.pi*i/20 for i in range(21)]],(X,y,Z),seg=40,vary=0); 
    for h,c in ((.10,wh),(.145,ye)): r=R*math.sqrt(1-(h/(R*.8))**2); ring(c,r+.002,.018,(X,y+h,Z),(HP,0,0),u=40,v=6,vary=0)
    ring(mat('#66e0ff',None,.3,glow=2.2),R+.028,.034,(X,y,Z),(HP,0,0),u=44,v=8,flat=1.4,vary=0); rod(li,(X,y+.2,Z),(X,y+.42,Z),.012,6); ball(mat('#ff5a4a',None,.3,glow=4),.022,(X,y+.43,Z))
    C_=['#ff5fa8','#4fd6ff','#ffc845','#8c6bff','#56e39f','#ff7a59']; bk=mat('#3a3560',None,.4,coat=.3)
    # eight tiles in a row that bends like a stage: each one a note, higher and higher
    for i in range(8):
        a=(i-3.5)*.215; r=.72; h=.09+.045*i; x,z=math.sin(a)*r,math.cos(a)*r*.98-.02; c=C_[i%6]
        with at((x,.05,z),(0,a,0)): box_M2(bk,(.142,h,.24),T((0,h/2,0)),r=.014); box_M2(mat(c,None,.35,glow=1.0),(.118,.026,.21),T((0,h+.004,0)),r=.012); [box(mat(c,None,.4,glow=.8),.10,.012,.008,(0,h-.045-.045*k,.121),r=0) for k in range(int((h-.03)/.045))]
swap(village=bell,harvest=cart,circuit=circuit,beach=wave,outback=outback,camp=camp,bridge=bridge,city=city)
# ---- 9 the detective's room: his gramophone, golden horn, doors in the case ----
def horn_lip(path,HR,u):      # the rim, over both walls of the horn
    up=Vector((0,0,1)); n=len(path)
    for i,p in enumerate(path): t=(path[min(n-1,i+1)]-path[max(0,i-1)]).normalized(); s=t.cross(up).normalized(); up=s.cross(t).normalized()
    r=HR(1)-.011; return [path[-1]+(s*math.cos(a)+up*math.sin(a))*r for a in [TAU*j/u for j in range(u)]]
def gramophone():
    disc(mat('#8f5f3a','wood',.6,coat=.2),.93,0,.05); lathe(mat('#7c2f36','knit',.95),[(.84,.05),(.83,.07),(.7,.072),(0,.072)],seg=48,along=0); [ring(mat(c,'knit',.95),r,.012,(0,.072,0),(HP,0,0),u=60,v=6) for r,c in ((.77,'#e3c083'),(.66,'#2f4f5f'))]
    dk=mat('#6d4229','wood',.45,coat=.4); wd=mat('#8f5a38','wood',.45,coat=.4); br=mat('#e6b04c',None,.24,metal=.9); bk=mat('#1f2026',None,.25,coat=.6)
    with at((-.06,.07,.02),(0,.30,0)):
        box(dk,.98,.05,.78,(0,.045,0),r=.02,seg=2); box(dk,.90,.62,.70,(0,.38,0),r=.03,seg=3)
        for s in (-1,1): box(wd,.385,.50,.022,(s*.212,.385,.352),r=.018,seg=2); box(dk,.27,.38,.012,(s*.212,.385,.361),r=.02,seg=2); box(wd,.235,.345,.012,(s*.212,.385,.364),r=.02,seg=2); ball(br,.026,(s*.045,.40,.375))
        box(wd,.72,.14,.60,(0,.755,.0),r=.03,seg=3); box(dk,.76,.025,.64,(0,.695,0),r=.01)
        cyl(br,.295,.295,.022,(0,.832,.03),seg=48); cyl(bk,.28,.28,.018,(0,.848,.03),seg=56,vary=0); [ring(mat('#3a3c45',None,.3,coat=.5),r,.0035,(0,.859,.03),(HP,0,0),u=56,v=4) for r in (.25,.22,.19,.16,.13)]; cyl(mat('#d9473f',None,.5),.085,.085,.008,(0,.860,.03),seg=28); cyl(br,.012,.012,.04,(0,.875,.03),seg=8)
        rod(br,(.45,.45,.0),(.57,.45,.0),.018,8); rod(br,(.57,.45,.0),(.57,.32,.0),.018,8); rod(dk,(.555,.32,.0),(.66,.32,.0),.028,9)
        tube(br,[(-.02,.885,.17),(-.16,.93,.06),(-.22,.95,-.12),(-.16,1.0,-.24)],.020,9,6); cyl(br,.045,.045,.04,(.0,.882,.18),seg=16); cyl(br,.06,.07,.10,(-.16,.85,-.25),seg=18)
        path=soft([(-.16,.88,-.25),(-.17,1.12,-.29),(-.11,1.34,-.25),(.01,1.50,-.12),(.13,1.61,.05)],8); n=len(path); u=80; HR=lambda t:.040+.05*t+.40*t**4.0
        def horn(m,off,lines=False):
            bm=bmesh.new(); R=[]; up=Vector((0,0,1)); 
            for i,p in enumerate(path):
                t=(path[min(n-1,i+1)]-path[max(0,i-1)]).normalized(); s=t.cross(up).normalized(); up=s.cross(t).normalized(); r=HR(i/(n-1))+off; R.append([p+(s*math.cos(a)+up*math.sin(a))*r for a in [TAU*j/u for j in range(u)]])
            V=[[bm.verts.new(q) for q in r] for r in R]
            for A,B in zip(V,V[1:]):
                for j in range(u): bm.faces.new((A[j],A[(j+1)%u],B[(j+1)%u],B[j]))
            pour(bm,m,vary=0); return R
        R=horn(mat('#dba23a',None,.28,metal=.75),0); tube(br,horn_lip(path,HR,u),.021,8,1,True); R=horn(mat('#c98a34',None,.45,metal=.35),-.022); [tube(mat('#8f5a1e',None,.4,metal=.5),[r[j] for r in R[8::3]]+[R[-1][j]],.0055,5,1) for j in range(0,u,8)]
# ---- 10 the night train: its own red engine and coal wagon ----
WHEELS=[]
def train():
    disc(mat('#46608a','grass',.95),.93,0,.05); stn=mat('#d6cdbd','stone',.85); X=.88; top=.56
    S=[(-X,0)]
    for cx in (-.58,0,.58):
        hw=.20; S+=[(cx-hw,0)]+[(cx-math.cos(a)*hw,.20+math.sin(a)*hw*1.05) for a in [math.pi*k/12 for k in range(13)]]+[(cx+hw,0)]
    S+=[(X,0),(X,top),(-X,top)]; plate(stn,S,.54,(0,.04,-.02))
    for cx in (-.58,0,.58): archstones(mat('#c0b5a2','stone',.85),cx,.20,.24,.255,n=9,t=.055,d=.02,low=.22)
    box(mat('#c0b5a2','stone',.85),1.80,.045,.64,(0,top+.05,-.02),r=.012); [box(stn,1.78,.06,.04,(0,top+.095,-.02+s*.30),r=.01) for s in (-1,1)]; box(mat('#6d655c','soil',.95),1.76,.03,.54,(0,top+.08,-.02),r=0)
    for i in range(17): box(mat('#6f4a30','wood',.8),.05,.02,.48,(-.80+.10*i,top+.098,-.02),r=.006)
    rl=mat('#aab2bd',None,.3,metal=.85); [box(rl,1.76,.026,.02,(0,top+.12,-.02+s*.21),r=.004) for s in (-1,1)]
    s=.050; y=top+.133+.0; FL=3.35  # its rails lie 5.1 under the floor of the cab
    with at((-.36,y,-.02),(0,0,0),s):
        with at((0,FL,0)): real('engine',steps=1,glow=1.6)
        with at((-5.4,FL-.2,0)): real('tender',steps=1)
        gw=mat('#46465c',None,.4,metal=.4); rd=mat('#b8323c',None,.4,coat=.3); go=mat('#e0a93a',None,.3,metal=.7)
        for zz in (-1,1):
            for x,r in ((8.0,1.92),(11.95,1.92),(15.9,1.92),(19.3,1.15),(2.2,1.25),(-3.0,1.15),(-7.8,1.15)):
                with at((x,r,zz*4.75)): ring(gw,r*.90,r*.10,(0,0,0),(0,0,0),u=26,v=6); ring(go,r*.79,r*.05,(0,0,.25*zz),u=26,v=5); cyl(go,r*.17,r*.17,.9,(0,0,0),(HP,0,0),seg=12); [rod(rd,(0,0,.1*zz),(math.cos(a)*r*.8,math.sin(a)*r*.8,.1*zz),r*.055,5) for a in [k/8*TAU for k in range(8)]]
            box(mat('#c9ced8',None,.3,metal=.8),8.5,.30,.22,(11.95,1.5,zz*5.45),r=.05); [cyl(go,.28,.28,.4,(x,1.5,zz*5.5),(HP,0,0),seg=12) for x in (8.0,11.95,15.9)]
    sm=mat('#f4f2f6',None,1); q=random.Random(8)
    for i,(x,yy,r) in enumerate([(.585,.83,.055),(.54,.92,.08),(.45,1.0,.105),(.32,1.06,.125),(.16,1.10,.135),(-.02,1.125,.13),(-.19,1.135,.115),(-.34,1.14,.09),(-.46,1.14,.06)]):
        for k in range(3): ball(sm,r*(.72+.28*q.random()),(x+(q.random()-.5)*r*.7,y+yy+(q.random()-.5)*r*.7,-.02+(k-1)*r*.5),u=14,v=10,vary=0)
    pin=mat('#2f5f52',None,.85)
    for x,z,s in ((-.74,.44,1),(-.50,.66,.75),(.70,.48,.9),(.46,.72,.65)): cyl(mat('#5f4030',None,.9),.025*s,.025*s,.1*s,(x,.09,z)); [lathe(pin,[(.15*s*(1-.25*k),0),(.02*s,.19*s),(0,.2*s)],(x,.11+.10*s*k,z),seg=12) for k in range(3)]
# ---- 11 the snowy lodge: the milk and the honey before its door ----
_mh=K.milkhoney
def milkhoney():
    Y=lambda y:y*1.28 if y<3 else 3.84+(y-3)*.62          # walls higher, roof flatter: from above one must see the logs, not only snow
    def sq(V): V=V.copy(); V[:,1]=np.vectorize(Y)(V[:,1]); V[:,2]*=.50; return V
    with at((.02,0,.36),(0,0,0),.60): K.mh_table()
    sn=mat('#f3f8ff',None,.9); disc(mat('#eaf2fb',None,.9),.93,0,.05)
    with rough(.05,2.2,5): [ball(sn,s,(math.cos(a)*r,.05,math.sin(a)*r),(1.25,.55,1),(0,-a,0),u=20,v=12,vary=0) for a,r,s in ((.25,.82,.11),(2.75,.83,.12),(3.3,.78,.17),(4.0,.76,.15),(5.0,.78,.16),(6.1,.80,.14))]
    with at((0,.06,-.42),(0,.06,0),.262):
        real('lodge',steps=1,bend=sq,glow=1.7,re={'#ffffff':'#d3e0f0'}); ic=mat('#dff1fb',None,.1,coat=1); q=random.Random(3); e=2.42*.50
        for i in range(17): l=.14+.26*q.random(); lathe(ic,[(.07,0),(.042,-l*.5),(0,-l)],(-2.75+5.5*i/16,Y(3.02),e+.06),seg=7,vary=0)
        for y,z in ((3.20,e),(5.20,0),(3.20,-e)): tube(sn,[(-2.98+5.96*i/14,Y(y)+.04*math.sin(i*1.9+z),z) for i in range(15)],lambda t:.16+.03*math.sin(t*40),10,3,vary=0)
        for x in (-2.95,2.95): [tube(sn,[(x,Y(3.2),k*e),(x,Y(4.2),k*e/2),(x,Y(5.2),0)],.14,9,4,vary=0) for k in (-1,1)]
        lathe(sn,[(.62,0),(.60,.12),(.40,.26),(0,.32)],(1.4,Y(6.25),-.6*.50),seg=18,vary=0)
    for x,z,s in ((-.80,-.10,.115),(.82,-.08,.10)):
        with at((x,.05,z),(0,0,0),s): real('snowpine')
# ---- 12 blossom valley: the hall with two dark roofs, a wide cherry tree, the kite ----
def cherry(x,y,z,s,seed=1):
    bk=mat('#6b4437','bark',.95); q=random.Random(seed)
    with at((x,y,z),(0,seed,0),s):
        tube(bk,[(0,-.05,0),(.03,.22,0),(0,.42,.0)],lambda t:.085-.02*t,9,4); E=[]
        for i in range(6): a=i/6*TAU+.3; e=(math.cos(a)*.42,.74+.05*math.sin(i*2),math.sin(a)*.36); tube(bk,[(0,.36,0),(e[0]*.45,.52,e[2]*.45),e],lambda t:.05-.03*t,7,4); E.append(e)
        for i in range(34): a=i*2.39996; r=.60*math.sqrt((i+.5)/34); ball(mat(('#f7b8cc','#fbd0de','#f29dbb','#ffe3ec')[i%4],None,.85),.165*(.8+.35*q.random()),(math.cos(a)*r*1.1,.90+.10*(1-(r/.6)**2)+.05*(i%2),math.sin(a)*r),(1.1,.70,1.05),u=12,v=9,vary=.04)
def kite():
    disc(mat('#8fcb62','grass',.95),.93,0,.05); g=mat('#8fcb62','grass',.95)
    hill=lambda x,z:max(.05,-.02+.22*math.sqrt(max(0,1-(x/.86)**2-((z+.20)/.66)**2)))
    with rough(.02,2,2): ball(g,.86,(0,-.02,-.20),(1,.25,.77),cut=0,u=48,v=20,vary=0)
    q=random.Random(7); G_=[mat(c,None,.8) for c in ('#7dbb52','#99d06a')]
    for i in range(46):
        a=q.random()*TAU; r=.88*math.sqrt(q.random()); x,z=math.cos(a)*r,math.sin(a)*r
        if z<-.05: continue
        for j in range(3): leaf(G_[j%2],(x,hill(x,z)-.01,z),(q.random()-.5,1.4,q.random()-.5),.08,.022,.2,q.random()*3)
    with at((-.20,.165,-.28),(0,.24,0),.155): real('hanok',steps=1,re={'#f3e3c6':'#8f342b','#a83a32':'#a83a32'},glow=1.0)
    cherry(.52,hill(.52,-.30),-.30,.92,2); cherry(-.74,hill(-.74,.16)-.0,.16,.42,5)
    pt=mat('#fbbdd2',None,.7)
    for i in range(26): a=q.random()*TAU; r=.86*math.sqrt(q.random()); x,z=math.cos(a)*r,math.sin(a)*r; ball(pt,.024,(x,hill(x,z)+.02,z),(1.2,.25,.8),(0,a,.2),u=8,v=5,vary=.1) if z>0 else None
    with at((0,0,0)): K.kite_only(hill)
# ---- 13 the old library: a tower of books, and the library itself on top ----
def books():
    K.books_only(); y=K.BOOKTOP[0]
    with at((0,y,-.02),(0,0,0),.112): real('oldlib',steps=1,glow=1.5)
# ---- 14 the lake: the same water as at the Mountain's foot ----
def boat():
    K.boat_real()
    # a sandy bank with rocks of the Mountain's own stone
    sa=mat('#f0dca8','sand',.95); rk=mat('#cfc4ae','stone',.95); XS=[i/14*.9-.45 for i in range(15)]
    with rough(.03,3,5): ball(sa,.34,(-.34,.0,-.66),(1.5,.30,.62),u=26,v=12,vary=0); ball(sa,.22,(.52,.0,-.62),(1.3,.32,.7),u=22,v=12,vary=0)
    with rough(.04,7,2): [ball(rk,r,(x,.07,z),(1.2,.8,1),(0,x*8,0),u=14,v=10,vary=.1) for x,z,r in ((-.62,-.50,.085),(-.10,-.66,.07),(.34,-.60,.06),(.70,-.42,.055))]
swap(study=gramophone,train=train,lodge=milkhoney,blossom=kite,library=books,lake=boat)
