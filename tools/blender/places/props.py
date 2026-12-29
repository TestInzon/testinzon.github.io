"""props.py OUTDIR [samples] : what moves or is moved. Lit by the game's own lamps, so a file holds colour and the soft shade in the corners.
village-props: the table and what is on it, stool, lantern, bell, the mill's sails, the owl. folk: the passers-by of every place, six animals
(none of the ten players, none of the five faces that may not be used), each one mesh that bends at six joints: body, head, two arms, two legs."""
from village import *
W=World(True); R0=2.1
def table(): # its top at y=.20, the round of its rim reaches .085 beyond R0, as the film expects
    pc=Piece(); n=9; w=2*R0/n
    for i in range(n):
        x0,x1=-R0+i*w+.006,-R0+(i+1)*w-.006; h=lambda x:math.sqrt(max(0,R0*R0-x*x)); xs=np.linspace(x0,x1,5); o=[(x,-h(x)) for x in xs]+[(x,h(x)) for x in xs[::-1]]; o=[p for k,p in enumerate(o) if math.hypot(p[0]-o[k-1][0],p[1]-o[k-1][1])>.01]
        V,F=slab(o,.13,.012); pc.add((V,F),['#9c6a40','#a87548','#91603a','#a26c3e'][i%4],M((0,.135,0),(-HP,0,0)),var=.08)
        for k in range(3): x=x0+(x1-x0)*(.25+.25*k); L=h(x)*.7; z=(R(i*5+k)-.5)*L; pc.add(([(x-.006,.2012,z-L*.45),(x+.006,.2012,z-L*.45),(x+.004,.2012,z+L*.45),(x-.004,.2012,z+L*.45)],[(0,3,2),(0,2,1)]),'#7a4d2c',var=0) # the grain
    pc.add(ring(R0,.085,56,8),'#7a4c2c',M((0,.13,0))); 
    pc.add(lathe([(0,.072),(R0,.072)],40),'#91603a',var=0) # and boards under it
    for k in range(12): a=k*TAU/12; pc.add(ball(.022,6,4),'#c9a45a',M((math.cos(a)*(R0+.08),.13,math.sin(a)*(R0+.08))))
    pc.add(lathe([(0,-1.72),(.36,-1.72),(.3,-1.55),(.18,-1.2),(.27,-.85),(.2,-.5),(.34,-.18),(.62,-.05)],18),'#7a4c2c')
    for k in range(4): a=k*HP+PI/4; pc.add(tube([(math.cos(a)*.15,-1.42,math.sin(a)*.15),(math.cos(a)*.55,-1.52,math.sin(a)*.55),(math.cos(a)*.95,-1.80,math.sin(a)*.95)],.13,8,.09),'#6b4026'); pc.add(ball(.11,8,5),'#6b4026',M((math.cos(a)*.98,-1.80,math.sin(a)*.98)))
    return pc
def stool():
    pc=Piece(); pc.add(lathe([(0,-.58),(.42,-.58),(.47,-.54),(.49,-.48),(.47,-.435),(.42,-.42),(0,-.42)],22),'#a87548'); pc.add(ring(.40,.012,22,4),'#7a4d2c',M((0,-.422,0)))
    for k in range(4):
        a=k*HP+PI/4; c,s=math.cos(a),math.sin(a); pc.add(tube([(c*.30,-.56,s*.30),(c*.36,-1.2,s*.36),(c*.43,-1.9,s*.43)],.062,8,.046),'#7a4c2c'); b=a+HP; pc.add(tube([(c*.365,-1.30+.10*(k%2),s*.365),(math.cos(b)*.365,-1.30+.10*(k%2),math.sin(b)*.365)],.030,6),'#8a5a36')
    return pc
def supper():
    pc=Piece(); T_=.212
    pc.add(cyl(.42,.40,.05,24,.014),'#b98450',M((0,T_,0))); pc.add(ring(.405,.014,24,4),'#8a5c34',M((0,T_+.045,0)))
    def loaf(x,z,ry,k,c):
        q=M((x,T_+.05,z),(0,ry,0),k); V,F=ball(1,14,9); V=V*[.23,.115,.135]+[0,.10,0]; V[:,1]=np.maximum(V[:,1],.0); sh=lambda V,c=hexc(c):c*(.72+.5*smooth(.02,.2,(V[:,1]-T_-.05)/k)[:,None]); pc.add((V,F),sh,q,var=0)
        for i in (-1,0,1): pc.add(ball(1,8,4),'#f3d9a4',q @ M((i*.10,.205-.012*abs(i),0),(0,.5,0),(.022,.012,.085)),var=0)
    loaf(-.12,.09,.35,1.0,'#c8843e'); loaf(.13,-.10,-.35,.95,'#d39a52'); 
    pc.add(lathe([(.15,0),(.16,.02),(.16,.10),(.14,.12),(0,.12)],18,()),'#f0c75a',M((.17,T_+.05,.17))); pc.add(ball(.022,6,4),'#d9a936',M((.20,T_+.168,.20)))
    return pc
def apple(c):
    pc=Piece(); V,F=ball(1,12,9); V=V*[.105,.098,.105]; r=np.hypot(V[:,0],V[:,2]); V[:,1]+=np.where(V[:,1]>0,-.035*np.exp(-(r/.035)**2),.02*np.exp(-(r/.03)**2)); b=hexc(c)
    pc.add((V+[0,.09,0],F),lambda V:b*(1+.35*noise(V[:,0]*22,V[:,2]*22+V[:,1]*9)[:,None]),var=0); pc.add(tube([(0,.155,0),(.012,.215,.006)],.008,5),'#5b3a28'); pc.add(slab([(0,0),(.03,-.014),(.07,0),(.03,.016)],.004,.001),'#6fae45',M((.012,.20,.006),(-1.0,.4,.3))); return pc
def posy():
    pc=Piece(); pc.add(lathe([(.055,0),(.085,.03),(.098,.08),(.075,.14),(.055,.165),(.068,.185)],14),'#6f9db8'); pc.add(ring(.092,.006,14,4),'#f3ead6',M((0,.085,0))); pc.add(lathe([(.0,.15),(.058,.17)],14),'#3f5b34')
    for i in range(9):
        a=i*2.4; r=.03+.085*(i/9); y=.27+.05*((i*3)%4)/3; x,z=math.cos(a)*r,math.sin(a)*r; pc.add(tube([(x*.3,.15,z*.3),(x,y,z)],.006,4),'#4c7f3e'); c=['#ffd35c','#ff8fae','#ffffff','#b58af0','#ff8f4a'][i%5]
        for k in range(5): b=k*TAU/5; pc.add(ball(1,5,3),c,M((x+math.cos(b)*.026,y+.004,z+math.sin(b)*.026),(0,-b,.25),(.026,.010,.018)),var=.03)
        pc.add(ball(.014,5,3),'#8a5a10' if c=='#ffd35c' else '#ffcf4a',M((x,y+.01,z)))
    for i in range(6): a=i*1.1; pc.add(slab([(0,0),(.05,-.022),(.12,0),(.05,.022)],.004,.001),'#5b8c48',M((math.cos(a)*.05,.18,math.sin(a)*.05),(-HP+.5,-a,0)))
    return pc
def runner(): # one metre long, one wide: a checked cloth
    pc=Piece(); nx,nz=18,8
    for i in range(nx):
        for j in range(nz):
            c='#4a7896' if (j in (0,nz-1)) else ['#f6eedd','#a9c1cc','#7da2b6'][(i%2)+(j%2)]; x0,x1,z0,z1=i/nx-.5,(i+1)/nx-.5,j/nz-.5,(j+1)/nz-.5; y=.006; pc.add(([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],[(0,3,2),(0,2,1)]),c,var=0)
    return pc
def lantern(): # the lamp over the table. its light is at y=.1 to .5
    pc=Piece(); ir='#2f2c3a'; pc.add(lathe([(0,-.20),(.10,-.16),(.30,-.10),(.34,-.06),(.30,0),(0,0)],8),ir); pc.add(ball(.06,8,5),'#d9a441',M((0,-.20,0)))
    for k in range(8): a=(k+.5)*TAU/8; pc.add(tube([(math.cos(a)*.29,-.02,math.sin(a)*.29),(math.cos(a)*.36,.62,math.sin(a)*.36)],.022,5),ir)
    pc.add(ring(.365,.032,16,5),ir,M((0,.62,0),(0,PI/8,0))); pc.add(lathe([(.46,.62),(.33,.78),(.16,.96),(.12,1.05),(.16,1.09),(.05,1.16),(0,1.18)],8,()),ir); pc.add(lathe([(.0,.63),(.46,.615)][::-1],8),'#3a3548'); pc.add(ring(.07,.02,10,5),ir,M((0,1.22,0),(HP,0,0))); pc.add(tube([(0,1.26,0),(0,1.42,0)],.02,5),ir); return pc
def flame():
    pc=Piece(); pc.add(lathe([(.27,.0),(.335,.60)],8),'#ffe0a0',var=0); pc.add(lathe([(0,.05),(.10,.14),(.12,.24),(.05,.40),(0,.50)],10),'#fffbe6',var=0); return pc
def bell():
    pc=Piece(); g='#e2ab3c'; pc.add(lathe([(.50,-.98),(.565,-.96),(.56,-.88),(.47,-.74),(.40,-.45),(.35,-.18),(.24,-.03),(.08,.0),(0,.0)],20),g); pc.add(lathe([(0,-.10),(.30,-.2),(.37,-.7),(.50,-.98)][::-1],20),'#8a6420'); pc.add(ring(.49,.02,20,5),'#c98f28',M((0,-.80,0))); pc.add(ring(.385,.016,20,5),'#c98f28',M((0,-.40,0))); pc.add(tube([(0,-.1,0),(0,-.95,0)],.03,6),'#5b4a30'); pc.add(ball(.11,8,6),'#5b4a30',M((0,-.98,0))); pc.add(box(1.75,.17,.17,.03),'#5b3d28',M((0,.10,0))); pc.add(box(.18,.16,.10,.02),'#2f2c3a',M((0,.0,0))); return pc
def sails(): # round the middle, their faces to z
    pc=Piece(); pc.add(cyl(.20,.14,.30,10),'#5b3d28',M((0,0,-.05),(HP,0,0)))
    for k in range(4):
        q=M((0,0,0),(0,0,k*HP+.3)); pc.add(box(.11,4.3,.09,.02),'#6b472e',q @ M((0,2.15,.1)))
        for i in range(8): pc.add(plain(.95,.045,.04),'#8a5b38',q @ M((.42,.9+i*.45,.10)))
        for x in (.48,.88): pc.add(plain(.045,3.3,.04),'#8a5b38',q @ M((x,2.5,.11)))
        g=grid(2,3,lambda u,v:(.06+u*.80,.92+v*3.12,.135+.05*math.sin(u*PI))); pc.add(g,'#f4ead4',q,var=0); pc.add((g[0]-[0,0,.012],g[1][:,::-1]),'#e4d6ba',q,var=0)
    return pc
def owl():
    b=Piece(); V,F=blob([((0,.28,0),(.22,.28,.21)),((-.10,.16,0),(.15,.16,.16)),((.03,.44,0),.17)],.05,260); br,cr=hexc('#8a6644'),hexc('#ead6b4')
    b.add((V,F),lambda V:br*(1-smooth(.06,.13,V[:,0])[:,None])+cr*smooth(.06,.13,V[:,0])[:,None]*(1-.25*(np.sin(V[:,1]*55)>.3)[:,None]),var=0)
    for s in (1,-1): b.add(ball(1,10,7),'#6d4e33',M((-.03,.28,s*.195),(0,0,.25),(.15,.24,.055))); [b.add(ball(1,6,4),'#57402b',M((-.09-.02*k,.18-.05*k,s*(.205)),(0,0,.9),(.10,.03,.035))) for k in range(3)]; [b.add(ball(1,5,4),'#e0a045',M((.10+.02*abs(k),.01,s*.08+k*.03),(0,0,0),(.045,.02,.014))) for k in (-1,0,1)]
    b.add(ball(1,8,5),'#57402b',M((-.24,.06,0),(0,0,-.7),(.16,.035,.09)))
    h=Piece(); V,F=blob([((0,.10,0),(.215,.195,.225)),((.06,.07,.09),.12),((.06,.07,-.09),.12)],.05,260); h.add((V,F),'#8a6644',var=0)
    for s in (1,-1):
        h.add(ball(1,10,5),'#f0dfc0',M((.155,.11,s*.095),(0,-s*.35,0),(.05,.115,.105)),var=0); h.add(ball(1,10,5),'#ffcf4a',M((.186,.115,s*.10),(0,-s*.35,0),(.032,.075,.072)),var=0); h.add(ball(1,9,5),'#17121c',M((.205,.115,s*.103),(0,-s*.35,0),(.024,.05,.048)),var=0); h.add(ball(.012,6,4),'#ffffff',M((.226,.138,s*.098)),var=0); h.add(tube([(.0,.24,s*.12),(.02,.32,s*.17),(-.01,.40,s*.20)],.055,6,.01),'#6d4e33')
    h.add(tube([(.19,.09,0),(.245,.05,0),(.235,.0,0)],.032,6,.008),'#e8a23a'); return b,h
# ---- the passers-by. They look along x; feet at 0, hips .46, shoulders 1.0, the middle of the head 1.36
FUR=dict(fox=('#c8713a','#f6e8d6','#4a2f26'),rabbit=('#b3a298','#f2e8df','#d99a98'),badger=('#75747e','#f4f1ea','#2f2f38'),mouse=('#9c9690','#ecdcd0','#dba8a2'),frog=('#7fa455','#e6ecc4','#5d8038'),hedgehog=('#dcb68c','#f3e2c6','#6a4c38'))
def folk(k):
    f,l,d=FUR[k]; pc=Piece(); H=lambda x=0,y=0,z=0,r=(0,0,0),s=1:M((.02+x,1.38+y,z),r,s); add=lambda b,vf,c,m=None,**o:pc.add(vf,c,m,bone=b,**o)
    # coat: tinted, with a hem, a line of buttons, a collar
    V,F=lathe([(.005,.40),(.29,.40),(.325,.43),(.32,.52),(.275,.74),(.235,.93),(.19,1.05),(.12,1.12),(0,1.14)],14,(1,)); r=np.hypot(V[:,0],V[:,2]); V=V*[1,1,1.02]; add(0,(V,F),'#ffffff',tint=1,var=0); add(0,ring(.318,.022,14,4),'#cfcfcf',M((0,.435,0)),tint=1); add(0,ring(.262,.026,12,4),'#5a4030',M((0,.775,0)))
    add(0,box(.05,.07,.09,.012),'#e2b34a',M((.272,.775,0)))
    for i in range(3): add(0,ball(.024,7,5),'#f0cf7a',M((.247-.030*i,.865+.082*i,0)),opt=1)
    add(0,tube([(.318,.42,.0),(.276,.74,0),(.235,.93,0),(.19,1.04,0)],.012,5),'#b8b8b8',tint=1)
    for s in (1,-1): add(0,box(.11,.10,.03,.012),'#dcdcdc',M((.17,.60,s*.238),(0,s*.9,.12)),tint=1,opt=1)
    add(0,ring(.158,.058,12,5),'#ffffff',M((0,1.085,0),(0,0,-.12),(1,.85,1)),tint=2); add(0,box(.05,.24,.09,.02),'#ffffff',M((.205,.95,.075),(.12,0,.10)),tint=2)
    # legs and arms
    for s,b in ((1,4),(-1,5)):
        add(b,tube([(0,.50,s*.115),(.0,.28,s*.118),(-.005,.12,s*.12)],.088,8,.070),'#4c4458'); V,F=blob([((.0,.07,0),(.085,.075,.08)),((.075,.045,0),(.10,.055,.082)),((0,.13,0),(.082,.06,.08))],.032,70) if 'boot' not in CROWN else CROWN['boot']; CROWN['boot']=(V,F); add(b,(V+[0,0,s*.12],F),'#3a2c28',low=(0,.12,.75))
        a=2 if s>0 else 3; add(a,tube([(0,1.02,s*.20),(.01,.88,s*.265),(.03,.70,s*.285)],.082,9,.070),'#ffffff',tint=1); add(a,ring(.070,.020,10,5),'#cfcfcf',M((.032,.69,s*.286)),tint=1); add(a,ball(1,7,5),f,M((.04,.625,s*.288),(0,0,0),(.062,.072,.052))); add(a,ball(1,6,5),f,M((.082,.645,s*.268),(0,0,.4),(.040,.026,.024)))
    # heads
    nose=lambda x,y,c='#241a18',r=.042:(add(1,ball(1,7,5),c,H(x,y,0,(0,0,0),(r*.9,r*.78,r)),var=0),add(1,ball(.010,4,3),'#ffffff',H(x+r*.62,y+r*.45,r*.3),var=0))
    def eyes(x,y,z,r=.040):
        for s in (1,-1): add(1,ball(1,7,5),'#17121c',H(x,y,s*z,(0,-s*.45,0),(r*.62,r*1.18,r)),var=0); add(1,ball(r*.30,5,3),'#ffffff',H(x+r*.55,y+r*.5,s*(z-r*.10)),var=0); add(1,tube([(.02+x-.005,1.38+y+r*2.0,s*(z-.03)),(.02+x-.005,1.38+y+r*2.35,s*(z+.01)),(.02+x-.02,1.38+y+r*2.0,s*(z+.045))],.010,4),d if k!='badger' else '#f4f1ea')
    def smile(x,y,w=.075): add(1,tube([(.02+x-.018,1.38+y+.018,w),(.02+x,1.38+y,w*.5),(.02+x+.004,1.38+y-.004,0),(.02+x,1.38+y,-w*.5),(.02+x-.018,1.38+y+.018,-w)],.008,4),'#4a2b26')
    ear=lambda pts,r,c,inner,s,m=1:None
    if k=='fox':
        V,F=blob([((0,0,0),(.265,.255,.275)),((.05,-.07,.13),.15),((.05,-.07,-.13),.15),((.22,-.05,0),(.17,.095,.105)),((.33,-.045,0),(.08,.062,.066))],.035,420); a,b=hexc(f),hexc(l)
        add(1,(V,F),lambda V:(lambda q:a*(1-q)+b*q)(smooth(-.005,.022,-(V[:,1]-1.38)-.035-.35*np.maximum(0,.10-V[:,0])+.10*(np.abs(V[:,2])>.13)*(V[:,0]>.02))[:,None]),H(),var=0); nose(.405,-.02); eyes(.225,.055,.105); smile(.33,-.095,.06)
        for s in (1,-1): add(1,lathe([(.115,0),(.075,.13),(.012,.28),(0,.285)],8),f,H(-.03,.17,s*.155,(s*.22,0,.05),(.62,1,1))); add(1,lathe([(.062,.19),(.012,.285),(0,.29)],8),d,H(-.03,.17,s*.155,(s*.22,0,.05),(.66,1,1.05))); add(1,lathe([(.075,.02),(.045,.13),(0,.20)],6),'#e9c9b8',H(.022,.175,s*.158,(s*.22,0,.05),(.5,1,1)))
        V,F=blob([((-.38,.50,0),(.12,.10,.10)),((-.52,.62,0),(.14,.14,.13)),((-.62,.80,0),(.12,.15,.115)),((-.62,.95,0),(.06,.10,.06))],.05,140); add(0,(V,F),lambda V:(lambda q:a*(1-q)+b*q)(smooth(.84,.89,V[:,1])[:,None]),var=0)
    if k=='rabbit':
        V,F=blob([((0,0,0),(.255,.25,.255)),((.11,-.08,.09),.15),((.11,-.08,-.09),.15),((.19,-.07,0),(.09,.075,.09))],.035,400); a,b=hexc(f),hexc(l)
        add(1,(V,F),lambda V:(lambda q:a*(1-q)+b*q)((smooth(.12,.17,V[:,0]-.02)*smooth(-.01,.03,1.38-V[:,1]))[:,None]),H(),var=0); nose(.275,-.02,'#d98a90',.032); eyes(.222,.055,.115); smile(.262,-.085,.05); add(1,box(.02,.05,.05,.008),'#ffffff',H(.255,-.118,0))
        for s in (1,-1):
            pts=[(-.03,.18,s*.09),(-.05,.36,s*.115),(-.055,.52,s*.14),(-.02,.66,s*.17)]; V,F=tube(pts,.082,9,.045); add(1,(V,F),f,H()); add(1,ball(.045,7,5),f,H(*pts[-1])); V,F=tube([(p[0]+.055-.01*i,p[1]+.02,p[2]) for i,p in enumerate(pts)],.045,6,.018); add(1,(V,F),'#e6b3ae',H())
        add(0,ball(.10,8,6),l,M((-.33,.52,0)))
    if k=='badger':
        V,F=blob([((0,0,0),(.27,.25,.275)),((.18,-.05,0),(.16,.105,.12)),((.03,-.08,.14),.14),((.03,-.08,-.14),.14)],.030,760); a,b,c=hexc(l),hexc(d),hexc(f)
        def bc(V): x,y,z=V[:,0]-.02,V[:,1]-1.38,np.abs(V[:,2]); band=smooth(.045,.062,z)*(1-smooth(.150,.170,z+.0*y))*smooth(-.075,-.045,y+.15*np.maximum(0,.2-x)); back=smooth(.0,.05,-x-.07); q=np.clip(band,0,1)[:,None]; r=a*(1-q)+b*q; back=back[:,None]; return r*(1-back)+c*back
        add(1,(V,F),bc,H(),var=0); nose(.335,-.015); eyes(.215,.055,.108,.036); smile(.30,-.085,.06)
        for s in (1,-1): add(1,ball(1,7,5),d,H(-.05,.20,s*.19,(0,0,0),(.05,.075,.07))); add(1,ball(1,8,5),l,H(-.025,.205,s*.195,(0,0,0),(.035,.05,.045)))
        add(0,ball(1,7,5),f,M((-.33,.52,0),(0,0,-.5),(.12,.07,.08)))
    if k=='mouse':
        V,F=blob([((0,0,0),(.25,.24,.25)),((.16,-.045,0),(.15,.11,.12)),((.27,-.04,0),(.07,.055,.06))],.035,360); a,b=hexc(f),hexc(l); add(1,(V,F),lambda V:(lambda q:a*(1-q)+b*q)((smooth(.10,.2,V[:,0]-.02)*smooth(.01,.04,1.38-V[:,1]))[:,None]),H(),var=0); nose(.345,-.02,'#d98a90',.036); eyes(.21,.055,.10,.042); smile(.28,-.085,.05)
        for s in (1,-1): add(1,ball(1,12,5),f,H(-.05,.20,s*.225,(s*-.15,-s*.35,0),(.045,.165,.165))); add(1,ball(1,10,4),'#e6b3ae',H(-.022,.20,s*.232,(s*-.15,-s*.35,0),(.035,.125,.125))); [add(1,tube([(.02+.24,1.38-.05+.02*q,s*.05),(.02+.22,1.38-.05+.05*q,s*.21)],.004,3),'#f2e8df') for q in (-1,0,1)]
        add(0,tube([(-.28,.48,0),(-.42,.40,.05),(-.55,.45,.02),(-.62,.60,-.04),(-.60,.74,-.02)],.030,6,.010),'#d9a49e')
    if k=='frog':
        V,F=blob([((0,-.02,0),(.265,.20,.29)),((.10,-.05,0),(.19,.15,.23)),((.05,.17,.145),.095),((.05,.17,-.145),.095)],.035,420); a,b=hexc(f),hexc(l); add(1,(V,F),lambda V:(lambda q:a*(1-q)+b*q)((smooth(.0,.022,1.38-V[:,1]-.075)*smooth(-.1,.05,V[:,0]))[:,None])*(1-.18*(noise(V[:,0]*14+3,V[:,2]*14)>.35)[:,None]*(V[:,1]>1.38)[:,None]),H(),var=0)
        for s in (1,-1): add(1,ball(1,12,8),'#fbf6e4',H(.095,.20,s*.150,(0,-s*.3,0),(.055,.072,.070)),var=0); add(1,ball(1,7,5),'#17121c',H(.132,.20,s*.155,(0,-s*.3,0),(.026,.052,.046)),var=0); add(1,ball(.013,6,4),'#ffffff',H(.156,.222,s*.148),var=0); add(1,ball(.009,5,4),d,H(.285,.02,s*.035))
        add(1,tube([(.02+.06,1.38-.02,.262),(.02+.20,1.38-.065,.18),(.02+.283,1.38-.085,0),(.02+.20,1.38-.065,-.18),(.02+.06,1.38-.02,-.262)],.010,5),'#4a5f28')
    if k=='hedgehog':
        V,F=blob([((.03,-.01,0),(.225,.215,.235)),((.17,-.055,0),(.14,.09,.10)),((.27,-.045,0),(.06,.05,.05))],.035,300); add(1,(V,F),f,H(),var=0); nose(.325,-.02); eyes(.215,.05,.10); smile(.265,-.09,.05); add(1,ball(1,12,7),'#5a4030',H(-.065,.04,0,(0,0,0),(.24,.27,.285)))
        for s in (1,-1): add(1,ball(1,7,5),f,H(.03,.15,s*.205,(0,0,0),(.035,.06,.055))); add(1,ball(1,8,5),'#efc8a8',H(.05,.15,s*.208,(0,0,0),(.025,.04,.036)))
        n=60
        for i in range(n):
            y=1-2*(i+.5)/n; a=i*2.399963; x,z=math.cos(a)*math.sqrt(1-y*y),math.sin(a)*math.sqrt(1-y*y)
            if x>.22+.35*max(0,y) or y<-.62: continue
            p=np.array([-.065+x*.22,.04+y*.25,z*.265]); dr=np.array([x-.45,y+.12,z]); dr/=np.linalg.norm(dr); u=np.cross(dr,[0,1,.1]); u/=np.linalg.norm(u); w=np.cross(dr,u); b0=[p+(u*math.cos(t)+w*math.sin(t))*.036 for t in (0,2.09,4.19)]; tip=p+dr*.135; V=np.array(b0+[tip]); add(1,(V,[(0,1,3),(1,2,3),(2,0,3)]),['#8a6a4c','#6e5038','#a5845f'][i%3],H())
    return pc
def hat(k):
    pc=Piece(); H=M((.02,1.38,0))
    if k=='police': pc.add(lathe([(.33,.13),(.345,.155),(.285,.185),(.275,.30),(.22,.43),(.10,.52),(0,.54)],12),'#2a3a66',H,bone=1); pc.add(ring(.282,.018,12,4),'#17203c',H @ M((0,.20,0)),bone=1); pc.add(ball(.040,8,6),'#e8bd4a',H @ M((0,.555,0)),bone=1); pc.add(slab([(math.cos(a)*(.075 if i%2 else .045),math.sin(a)*(.075 if i%2 else .045)) for i,a in enumerate(np.linspace(0,TAU,13)[:-1])],.02,.006),'#e8bd4a',H @ M((.272,.30,0),(0,HP,0),1) @ M((0,0,0),(-.12,0,0)),bone=1)
    if k=='cap': pc.add(lathe([(.265,.11),(.33,.15),(.31,.235),(.18,.29),(0,.30)],12),'#ffffff',H @ M((-.02,.02,0),(0,0,-.10)),bone=1,tint=1); pc.add(ball(1,12,5),'#cccccc',H @ M((.25,.135,0),(0,0,-.22),(.14,.018,.17)),bone=1,tint=1); pc.add(ball(.03,6,4),'#ffffff',H @ M((-.02,.325,0)),bone=1,tint=1)
    if k=='bonnet': pc.add(lathe([(.30,.06),(.38,.09),(.33,.13),(.285,.25),(.15,.35),(0,.37)],12),'#fff6e6',H @ M((-.09,.0,0),(0,0,.42)),bone=1); pc.add(ring(.31,.025,12,4),'#ffffff',H @ M((-.13,.13,0),(0,0,.42)),bone=1,tint=2)
    if k=='straw': pc.add(lathe([(0,.145),(.47,.10),(.48,.115),(.27,.17),(.25,.29),(.15,.34),(0,.345)],14),'#e2c069',H @ M((-.02,.03,0),(0,0,.08)),bone=1); pc.add(ring(.262,.022,12,4),'#ffffff',H @ M((-.02,.21,0),(0,0,.08)),bone=1,tint=2)
    if k=='lamp': pc.add(ring(.05,.010,8,4),'#2f2c3a',M((.05,.56,-.29),(HP,0,0)),bone=3); pc.add(lathe([(.075,.32),(.08,.35),(.072,.36)],8),'#2f2c3a',M((.05,0,-.29)),bone=3); pc.add(lathe([(.085,.47),(.03,.53),(0,.54)],8),'#2f2c3a',M((.05,0,-.29)),bone=3); [pc.add(tube([(.05+math.cos(a)*.066,.35,-.29+math.sin(a)*.066),(.05+math.cos(a)*.074,.475,-.29+math.sin(a)*.074)],.007,3),'#2f2c3a',bone=3) for a in (0,HP,PI,PI*1.5)]
    if k=='basket': pc.add(lathe([(.10,.36),(.15,.50),(.14,.50),(0,.44)],12,(1,)),'#c49a5e',M((.05,0,-.31)),bone=3); [pc.add(ring(.112+.014*q,.010,12,4),'#9c7440',M((.05,.39+.035*q,-.31)),bone=3) for q in range(3)]; pc.add(tube([(.05,.49,-.45),(.05,.60,-.40),(.05,.645,-.31),(.05,.60,-.22),(.05,.49,-.17)],.013,5),'#9c7440',bone=3); [pc.add(ball(.05,7,5),['#e0503a','#f2c84b','#8fbf4a','#e0503a'][q],M((.05+math.cos(q*1.6)*.06,.51,-.31+math.sin(q*1.6)*.06)),bone=3) for q in range(4)]
    return pc
def save(out,W,name,smp,meta={}):
    D={}; col={}
    for n in list(W.parts): # each part by itself: they never stand together
        A=World(True); A.parts={n:W.parts[n]}; A.build(); A.hidden(); A.scene(1); A.sky('#ffffff','#ffffff',1.0); l=A.bake([n],smp)[n]; D[n]=A.data[n]; col[n]=np.clip(D[n]['A']*np.clip(l*1.12,.22,1.),0,1)
    W.data=D; write(out+'/'+name,W,col,None,dict(props=1,**meta),2,4); print(W.count())
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 48; what=sys.argv[3] if len(sys.argv)>3 else 'both'
    if what in('both','props'):
        W=World(True); W['table'].put(table()); W['stool'].put(stool()); W['supper'].put(supper()); W['posy'].put(posy()); W['runner'].put(runner()); W['lantern'].put(lantern()); W['flame'].put(flame()); W['bell'].put(bell()); W['sails'].put(sails()); a,b=owl(); W['owl'].put(a); W['owlhead'].put(b); [W['apple%d'%i].put(apple(c)) for i,c in enumerate(('#d23f35','#9dbb48','#d9683a'))]; save(out,W,'village-props',smp)
    if what in('both','folk'):
        W=World(True); [W[k].put(folk(k)) for k in FUR]; [W[k].put(hat(k)) for k in ('police','cap','bonnet','straw','lamp','basket')]; save(out,W,'folk',smp)
