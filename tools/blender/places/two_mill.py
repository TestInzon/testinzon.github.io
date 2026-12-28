"""two_mill.py OUTDIR [samples] [look] : the mill's gate at the village's river, one of the things that need two (two.js, two-mill3d.js).
A small water mill on the bank below the pavilion: a stone race with a gate in it, an old wheel, the mill house on its foot in the river, a spout
where the flour comes out, and on the deck before it a windlass with a handle at each end. A file of its own (places3d/two-mill): the village itself
isn't touched and hasn't to be baked again. The land and the water round it are only there to shade it and are left out of the file.
Everything is given in the village's own metres. meta tells the page where to stand, what turns round what, and what one walks on."""
import square as Q
from village import *
OX,OY,OZ=-16.2,-5.35,-51.6; WY=Q.WATER-OY                      # the deck's top; the river, seen from there
W=World(); O=M((OX,OY,OZ)); WOOD='#8a6a4c'; DARK='#5b4030'; IRON='#33303a'; MOSS=['#5d7f45','#6f9150','#4f7040']
WHEEL=(1.2,WY-.30+1.65,-2.65); AXLE=(-2.4,.86,-.35); ARM=.12; GRIP=(-3.38,-1.42); GATE=(-2.4,-2.65)
def stones(pc,x0,x1,y0,y1,z,d,seed,size=.42,front=1): # a wall of laid stones along x, its face at z
    pc.add(box(x1-x0,y1-y0,d,.02),'#6f6b78',M(((x0+x1)/2,(y0+y1)/2,z-front*(d/2+.03)))); y=y0; j=0
    while y<y1-.05:
        h=min(y1-y,size*(.55+.2*R(seed+j))); x=x0-(j%2)*size*.4; i=0
        while x<x1-.04:
            w=size*(.8+.5*R(seed+j*7+i)); a,b=max(x,x0),min(x+w,x1); x+=w; i+=1
            if b-a>.08: q=M(((a+b)/2,y+h/2,z-front*.035),(0,0 if front>0 else PI,0)); pc.add(bar(b-a-.025,h-.025,.10,.03),STONE[int(R(seed+i*3+j)*4)],q,var=.14,opt=1)
        y+=h; j+=1
    pc.add(plain(x1-x0,y1-y0,.06),STONE[seed%4],M(((x0+x1)/2,(y0+y1)/2,z-front*.03)),lo=1)
def deck():
    pc=Piece(); x0,x1,z0,z1=-5.15,.15,-1.78,.50; n=19
    for i in range(n): w=(x1-x0)/n; pc.add(box(w-.015,.07,z1-z0+.05*(R(i)-.5),.012),[WOOD,'#94734f','#80614a'][i%3],M((x0+(i+.5)*w,-.035,(z0+z1)/2)),var=.10)
    for z in (z0+.2,z1-.2): pc.add(plain(x1-x0,.14,.12),DARK,M(((x0+x1)/2,-.14,z)))
    for x in (x0+.15,(x0+x1)/2,x1-.15):
        for z in (z0+.2,z1-.2): pc.add(cyl(.09,.08,1.7,7),DARK,M((x,-1.8,z)))
    m=5; g=Piece() # a ramp of boards from the bank
    for i in range(7): t=(i+.5)/7; pc.add(box(2.6,.06,.155,.012),['#94734f',WOOD][i%2],M((-2.4+.02*(R(i)-.5),-.03-t*.22,z1+.06+t*1.05),(.20,0,0)),var=.1)
    for x in (x0+.06,): # a rail on the water's side and at the left
        for z in (z0+.12,(z0+z1)/2,z1-.12): pc.add(cyl(.045,.04,.86,7),DARK,M((x,0,z)))
        pc.add(tube([(x,.80,z0+.10),(x,.82,z1-.10)],.036,6),WOOD); pc.add(tube([(x,.45,z0+.10),(x,.44,z1-.10)],.026,5),WOOD)
    return pc
def race(): # where the water waits, and the way to the wheel
    pc=Piece(); stones(pc,-5.3,-2.3,-2.2,-.62,-1.86,.26,3,.40,1); pc.add(box(3.1,.12,.36,.03),'#a39c9c',M((-3.8,-.58,-2.0)),var=.05); stones(pc,-2.3,3.1,-2.2,-.98,-1.86,.26,5,.40,1); pc.add(box(5.5,.10,.34,.03),'#a39c9c',M((.42,-.95,-2.0)),var=.05) # lower beside the wheel, so that one sees the water come
    stones(pc,-5.3,-.62,-2.2,-.62,-3.52,.26,11,.40,-1); pc.add(box(4.8,.12,.36,.03),'#a39c9c',M((-2.95,-.58,-3.36)),var=.05) # the far wall, before the house begins
    pc.add(box(.36,1.9,1.9,.05),'#8b8794',M((-5.3,-1.45,-2.68))); pc.add(box(.46,.12,2.0,.03),'#a39c9c',M((-5.3,-.46,-2.68)))
    pc.add(plain(8.2,.1,1.4),'#4c5a55',M((-1.2,-1.62,-2.68))) # its floor
    # the spring that fills it: a stone with a spout
    pc.add(box(.62,1.05,.80,.09),'#9a94a0',M((-5.34,.02,-2.68)),var=.05); pc.add(lathe([(.42,0),(.44,.08),(.30,.26),(0,.34)],8),'#a39c9c',M((-5.34,.54,-2.68),(0,.4,0),(.9,1,1.1))); pc.add(cyl(.085,.075,.34,8),'#6b6674',M((-5.08,.26,-2.68),(0,0,-HP+.12)))
    for i in range(16): # moss and rushes
        x=-5.2+R(i)*8; pc.add(ball(.10+.08*R(i+4),6,4),MOSS[i%3],M((x,-.52 if x<-2.4 else -.90,-1.95-.1*R(i+2)),(0,i,0),(1.6,.35,.8)),var=.1,opt=i%2)
    return pc
def frame(): # over the gate, with an arm out to the windlass
    pc=Piece(); x,z=GATE
    for q in (-2.0,-3.32): pc.add(box(.20,3.7,.20,.03),DARK,M((x,.12,q))); pc.add(box(.30,.20,.30,.04),IRON,M((x,-.42,q)))
    for q in (-2.0,-3.32): pc.add(box(.07,2.2,.09,.015),'#6b4a34',M((x+.12,-.35,q*.94-.17)))
    pc.add(box(.20,.22,3.55,.03),'#6b4a34',M((x,1.93,-1.80))); pc.add(tube([(x,1.05,-2.0),(x,1.80,-1.15)],.06,6),DARK)
    for q in (-.35,-2.65):
        pc.add(ring(.10,.035,14,6),IRON,M((x,1.74,q),(0,0,HP))); [pc.add(box(.03,.26,.09,.01),IRON,M((x+s*.06,1.80,q))) for s in (1,-1)]
    pc.add(tube([(x,1.845,-.35),(x,1.845,-2.65)],.012,5),'#4a4652')
    # what the windlass stands on
    for a in (-3.04,-1.76):
        for s in (1,-1): pc.add(tube([(a,0,AXLE[2]+s*.34),(a,AXLE[1]+.10,AXLE[2]+s*.03)],.058,7),DARK)
        pc.add(box(.12,.24,.20,.03),'#6b4a34',M((a,AXLE[1]+.02,AXLE[2]))); pc.add(box(.14,.08,.86,.02),DARK,M((a,.04,AXLE[2]))); pc.add(ring(.07,.022,12,5),IRON,M((a-(.07 if a<-2.4 else -.07),AXLE[1],AXLE[2]),(0,0,HP)))
    return pc
def house_():
    pc=Piece(); w,d,cx,cz=6.0,3.7,2.4,-5.22; q=M((cx,0,cz)); P=Piece(); h=2.75; rh=2.05
    P.add(box(w+.1,3.0,d+.1,.05),'#7d7a8a',M((0,-1.0,0)),var=.03); s=Piece(); stones(s,-w/2-.06,w/2+.06,-1.6,.5,d/2+.16,.2,23,.50,1); P.put(s)
    for k in (1,-1): s=Piece(); stones(s,-d/2-.04,d/2+.04,-1.6,.5,w/2+.16,.2,31+k,.50,1); P.put(s,M((0,0,0),(0,k*HP,0)))
    y0=.5
    for k,(ww,zz) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))): wall(P,ww,h-y0+(0 if k%2 else eave(rh,d,.42,.16)),zz,y0,0,k*HP,8 if k==0 else 4,4 if k==0 else 3,gable=rh*.93 if k%2 else 0)
    bm=lambda a,b,c,p,ry=0,rz=0,**o: P.add(bar(a,b,c,.025),'trim',M((0,0,0),(0,ry,0)) @ M(p,(0,0,rz)),**o)
    for k,(ww,zz) in enumerate(((w,d/2),(d,w/2),(w,d/2),(d,w/2))):
        o=dict(opt=1) if k==2 else {}; bm(ww+.12,.18,.14,(0,y0+.06,zz),k*HP,**o); bm(ww+.10,.16,.13,(0,h-.02,zz),k*HP,**o)
        for t in ((-1,-.52,.12,.55,1) if k==0 else (-1,0,1)): bm(.16,h-y0,.12,(t*(ww/2-.07),(h+y0)/2,zz),k*HP,**(o if abs(t)<1 else {}))
        if k%2: bm(.13,rh*.8,.11,(0,h+rh*.4,zz),k*HP); bm(d*.52,.12,.11,(0,h+rh*.42,zz),k*HP)
    rf=Piece(); roofrows(rf,w,d,rh,7,9,back=1); P.put(rf,M((0,h-.06,0)))
    P.add(box(.56,1.6,.56,.04),'brick',M((-1.9,h+rh*.8,-.5)),var=.03); P.add(box(.72,.13,.72,.04),'stone',M((-1.9,h+rh*.8+.82,-.5))); P.add(cyl(.11,.09,.28,7),'#9a5a40',M((-1.9,h+rh*.8+.86,-.5)))
    # a dormer with a hoist over the wheel, the windows, the door on the quay
    dm=Piece(); dm.add(box(1.15,1.05,1.4,.03),'wall',M((0,.5,-.55))); window(dm,0,.52,.16,.62,.70,5,box_=False,m=None); r2=Piece(); roofrows(r2,1.5,1.15,.6,3,4,.16,.05,0,back=2); dm.put(r2,M((0,1.0,-.45),(0,HP,0))); dm.add(box(.10,.12,.9,.02),'trim',M((0,1.42,.45))); dm.add(tube([(0,1.36,.82),(0,.95,.82)],.014,5),'#4a4652'); dm.add(ring(.05,.014,8,4),IRON,M((0,.90,.82),(HP,0,0))); P.put(dm,M((-1.0,h+rh*.16,d/2-.36)))
    window(P,1.05,2.18,d/2+.03,.46,.46,2,box_=False,shut=False); window(P,0,1.7,w/2+.03,.7,.8,4,box_=False,m=M((0,0,0),(0,HP,0))); window(P,-.0,1.7,w/2+.03,.7,.8,7,box_=False,m=M((0,0,0),(0,-HP,0)))
    door(P,-2.32,d/2+.02,1,m=M((0,-.36,0),(0,0,0),(-1,1,1)))
    # the axle's bearing, ivy, a round window with wheat over the wheel
    P.add(box(.62,.62,.16,.05),'#6b4a34',M((WHEEL[0]-cx,WHEEL[1],d/2+.16))); P.add(ring(.17,.045,16,6),IRON,M((WHEEL[0]-cx,WHEEL[1],d/2+.26),(HP,0,0)))
    for k in range(20): a=k/20; P.add(ball(.24*(1.2-a*.6),8,5),['#3d6b3a','#4d7f42','#5b8c48'][k%3],M((-w/2+.08+.30*a*R(k)+.08,-.6+a*3.4,d/2+.14+.05*R(k+3)),(0,k,0),(1,1.05,.55)),opt=k%2)
    pc.put(P,q,paints(1)); return pc
def quay(): # where the flour comes out
    pc=Piece(); stones(pc,3.12,5.55,-2.0,-.40,-1.24,.3,41,.44,1); pc.add(box(2.5,.14,2.26,.03),'#a39c9c',M((4.34,-.42,-2.35)),var=.04); s=Piece(); stones(s,-1.0,1.0,-2.0,-.40,.02,.2,47,.44,1); pc.put(s,M((3.12,0,-2.30),(0,-HP,0)))
    for i in range(4): pc.add(box(1.25,1.4,.42,.03),STONE[i%4],M((4.75,-1.17-i*.10,-1.0+i*.36)),var=.05)
    x,z=3.55,-2.78 # the spout out of the wall, over the sack
    pc.add(box(.40,.40,.34,.03),'#6b4a34',M((x,1.40,-3.28))); 
    for s_ in (1,-1): pc.add(box(.03,.20,.66,.008),WOOD,M((x+s_*.13,1.20,-3.06),(.75,0,0)))
    pc.add(box(.27,.03,.66,.008),'#a5825c',M((x,1.11,-3.09),(.75,0,0)))
    sack=lambda k,h,c: lathe([(.20*k,0),(.29*k,.05*h),(.31*k,.30*h),(.27*k,.62*h),(.20*k,.74*h)],12); pc.add(sack(1,.95,0),'#d9c49a',M((x,-.35,z)),var=.03); pc.add(ring(.205,.03,14,5),'#cdb588',M((x,.35,z)))
    for i,(a,b,r) in enumerate(((4.05,-3.02,.3),(3.98,-2.42,1.2))): pc.add(lathe([(.22,0),(.30,.05),(.31,.30),(.25,.56),(.10,.64),(.16,.74),(0,.72)],12),['#d2bd92','#dcc9a2'][i],M((a,-.35,b),(.08*(i-.5),r,.06)),var=.04); pc.add(ring(.105,.02,10,4),'#8a5c34',M((a,.285,b)))
    pc.add(ball(.09,6,4),'#8a5a34',M((3.3,-.32,-2.0),(0,0,0),(1.4,.3,1)))
    return pc
def wheel():
    pc=Piece(); n=12
    for s in (1,-1):
        for i in range(n*2): a=(i+.5)*TAU/n/2; pc.add(box(.42,.17,.055,.012),['#6f5138','#7a5a3e'][i%2],M((0,0,0),(0,0,a)) @ M((0,1.42,s*.36),(0,0,0)),var=0)
        for i in range(n//2): a=i*TAU/n*2; pc.add(box(.10,1.36,.07,.015),'#634630',M((0,0,0),(0,0,a)) @ M((0,.72,s*.36)),var=0)
        pc.add(ring(1.50,.018,48,4),IRON,M((0,0,s*.395),(HP,0,0)),var=0)
    for i in range(n): a=i*TAU/n; q=M((0,0,0),(0,0,a)); pc.add(box(.05,.40,.80,.012),'#8a6a4c',q @ M((0,1.46,0)),var=0); pc.add(box(.24,.035,.70,.008),'#7a5a3e',q @ M((.11,1.27,0),(0,0,.25)),var=0)
    pc.add(cyl(.23,.23,.96,18,.03),'#5b4030',M((0,0,-.48),(HP,0,0)),var=0); pc.add(cyl(.09,.09,1.5,12),IRON,M((0,0,-.95),(HP,0,0)),var=0)
    for s in (1,-1): pc.add(ring(.225,.028,18,5),IRON,M((0,0,s*.40),(HP,0,0)),var=0)
    pc.add(lathe([(.14,0),(.12,.07),(.0,.10)],14),'#4a4652',M((0,0,.48),(HP,0,0)),var=0)
    return pc
def crank():
    pc=Piece(); X=lambda x,rz=-HP:M((x,0,0),(0,0,rz)); L=.42; mid=AXLE[0]
    pc.add(cyl(.05,.05,1.76,12),IRON,X(-.88),var=0); pc.add(cyl(.15,.15,.98,16,.02),'#8a6a4c',X(-.49),var=0)
    for s in (1,-1): pc.add(cyl(.215,.215,.05,18,.012),'#6b4a34',X(s*.50-.025),var=0)
    for i in range(7): pc.add(ring(.165,.017,18,5),'#4a4652',M((-.16+i*.052,0,0),(0,0,HP)),var=0)
    for s in (1,-1): # an arm at each end, and on it a round knob, so that a paw, a fin and a wing can hold it from the side
        pc.add(box(.045,ARM+.13,.085,.015),IRON,M((s*.855,ARM/2,0)),var=0); pc.add(ring(.055,.016,12,5),IRON,M((s*.885,0,0),(0,0,HP)),var=0); g=GRIP[0 if s<0 else 1]-mid
        pc.add(cyl(.017,.017,.13,8),IRON,X(.85 if s>0 else -.98) @ M((-ARM,0,0)),var=0); pc.add(ball(.060,16,12),'#c08a52',M((g,ARM,0),(0,0,0),(1.0,1,1)),var=0)
    return pc
def gate():
    pc=Piece(); 
    for i in range(4): pc.add(box(.09,.27,1.06,.015),['#7a5a3e','#6f5138'][i%2],M((0,-.42+i*.28,0)),var=.06)
    for s in (1,-1): pc.add(box(.05,1.12,.10,.012),IRON,M((.055,0,s*.32)))
    pc.add(ring(.07,.018,10,5),IRON,M((0,.62,0),(0,0,HP))); return pc
def crate(): # for whoever is small
    pc=Piece(); n=4
    for i in range(n): pc.add(box(.15,.04,.60,.01),[WOOD,'#94734f'][i%2],M(((i-1.5)*.156,.20,0)),var=.1)
    for z in (.27,-.27): pc.add(box(.62,.17,.04,.01),'#80614a',M((0,.10,z)),var=.1)
    for x in (.29,-.29): pc.add(box(.04,.17,.5,.01),'#80614a',M((x,.10,0)),var=.1)
    return pc
def ctx(): 
    pc=Piece(); g=drape(grid(40,40,lambda u,v:(OX-14+u*28,0,OZ+12-v*26)),Q.ground); pc.add(g,'#7da24f',var=0); 
    w=grid(4,4,lambda u,v:(OX-16+u*32,Q.WATER,OZ+2-v*22)); pc.add(w,'#4f9dbd',var=0); return pc
MOVE=dict(wheel=(wheel,WHEEL,2),crank=(crank,AXLE,0),gate=(gate,(GATE[0],-1.02,GATE[1]),None),crate0=(crate,(GRIP[0]-.52,0,-.43),None),crate1=(crate,(GRIP[1]+.52,0,-.43),None))
def layout():
    for n,p in (('millhouse',house_()),('millwork',Piece())): W[n].put(p,O)
    for f in (deck,race,frame,quay): W['millwork'].put(f(),O)
    for n,(f,at,ax) in MOVE.items(): W[n].put(f(),O @ M(at))
    W['ctx'].put(ctx())
    at=lambda p:[round(float(a+b),3) for a,b in zip(p,(OX,OY,OZ))]
    return dict(at=[OX,OY,OZ],water=round(WY,3),wheel=at(WHEEL),crank=at(AXLE),arm=ARM,crates=[at(MOVE['crate%d'%i][1]) for i in (0,1)],gate=at(MOVE['gate'][1]),grips=[at((x,AXLE[1],AXLE[2])) for x in GRIP],spout=at((3.55,.98,-2.80)),sack=at((3.55,.34,-2.78)),spring=at((-4.84,.22,-2.68)))
if __name__=='__main__':
    out=sys.argv[1]; smp=int(sys.argv[2]) if len(sys.argv)>2 else 16; t=time.time(); meta=layout(); W.build(); ALL=list(W.data); print(W.count()); W.hidden(); res={}
    from mathutils import Matrix
    for night in (1,0):
        W.scene(night)
        if night:
            W.sky('#6a5a9a','#24307a',.80); W.light('SUN',(5,9,-9),'#a9bcff',1.9,.06); W.light('POINT',(OX+5.1,OY+1.6,OZ-2.6),'#ffb060',60,.25)
        else: W.sky('#fff0da','#9ccdf6',1.15); W.light('SUN',(-9,13,9),'#fff0d2',4.6,.03)
        names=[n for n in ALL if n!='ctx']; lit=W.bake(names,smp); W.probe,keep=[],W.probe # what turns is lit as it is on average, or its bright side would turn with it
        for n,(f,p,ax) in MOVE.items():
            if ax is None: continue
            o=W.ob[n]; c=Matrix.Translation((p[0]+OX,-(p[2]+OZ),p[1]+OY)); S=lit[n].copy(); k=7
            for i in range(1,k+1): o.matrix_world=c @ Matrix.Rotation(i*TAU/(k+1)*(1 if ax==0 else -1),4,'X' if ax==0 else 'Y') @ c.inverted(); bpy.context.view_layer.update(); S+=W.bake([n],max(4,smp//4))[n]
            o.matrix_world=Matrix.Identity(4); lit[n]=S/(k+1)
        W.probe=keep; res[night]={n:film(lit[n]*W.data[n]['A']+(W.data[n]['E'][:,:3] if night else W.data[n]['E'][:,3:]),1.25 if night else 1.0) for n in names}
        if len(sys.argv)>3 and not night:
            sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(o); sc.camera=o; cam.angle=math.radians(50)
            for i,(e,a) in enumerate((((-.2,2.4,7.5),(.4,.7,-2)),((-7,2.5,3),(0,.5,-2.5)))): ob_=lambda p:Vector((p[0]+OX,-(p[2]+OZ),p[1]+OY)); o.location=ob_(e); o.rotation_euler=(ob_(a)-ob_(e)).to_track_quat('-Z','Y').to_euler(); sc.render.resolution_x,sc.render.resolution_y=960,600; sc.cycles.samples=24; sc.view_settings.view_transform='Standard'; sc.render.filepath=out+'/look%d.png'%i; bpy.ops.render.render(write_still=True)
    W.data={n:d for n,d in W.data.items() if n!='ctx'}; write(out+'/two-mill',W,res[1],res[0],meta); print(round(time.time()-t),'s')
