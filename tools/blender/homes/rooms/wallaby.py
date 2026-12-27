"""Wally: a glasshouse full of wattle. A wallaby never walks where it can hop: a trampoline, and a ball on it that can't stop either.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest, the hedge with the hole too, is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *; import kit
def wattle(r,lf,ye,a,b,n=5,l=.24,balls=7,s=1.,stem=None):
    """a twig of golden wattle, as he wears it: long thin leaves and soft yellow balls"""
    a,b=Vector(a),Vector(b); spray(r.choice(lf),stem or lf[0],a,b,n,l,.055*s)
    for k in range(balls):
        t=.25+.75*r.random(); p=a.lerp(b,t)+Vector(((r.random()-.5)*.19*s,(r.random()-.5)*.15*s,.02+.09*r.random())); q=(.026+.019*r.random())*s; ball(ye[k%3],q,p,u=6,v=3,vary=.18)
def make():
    G_=mat('#fffdf6','wood',.5,coat=.15); SG=mat('#b1cba2','wood',.72); SD=mat('#a6c297','wood',.75); DK=mat('#6b9a60','wood',.6); CR=mat('#fff3d6','wood',.55,coat=.15); F1=mat('#dfbd8c','stone',.88); F2=mat('#cfa977','stone',.88); F3=mat('#e6c99e','stone',.88)
    lf=[mat(c,None,.55) for c in ('#6fa348','#5c9040','#86b558')]; ye=[mat(c,None,.8,glow=.10) for c in ('#ffcf2e','#f6b51b','#ffdc55')]; WD=mat('#a5703f','wood',.65); st=mat('#cfd6dd',rough=.2,metal=.95)
    r=random.Random(9)
    # stone tiles, right to the back wall and out over the edge of the house
    kit.STAY[0]=True; q=.6125; box(mat('#b08a58',None,.95),7.4,.05,7.28,(0,-.035,.6),r=0,vary=0,behind=True)
    for i in range(12):
        for j in range(12): m=(F1,F2,F3)[(i*5+j*3+(i*j)%4)%3]; box(m,q-.010,.18,7.3/12-.010,(-3.675+q*(i+.5),-.09,-3.05+7.3/12*(j+.5)),r=0,vary=.10)
    kit.STAY[0]=False
    # the garden wall at the back, of boards, with a round-topped way out
    ev,rg=2.86,4.75; cx,hw,sp=-.16,1.30,1.36; hole=arch_hole(cx,hw,sp); boards(SG,-3.55,3.55,-2.62,lambda x:ev,hole,w=.36)
    ring(CR,hw+.075,.105,(cx,sp,-2.55),u=40,v=8,arc=math.pi,flat=1.1); [box(CR,.21,sp,.21,(cx+s*(hw+.075),sp/2,-2.55),r=.03,seg=2) for s in (-1,1)]; [box(CR,.29,.16,.27,(cx+s*(hw+.075),.08,-2.55),r=.02) for s in (-1,1)]
    skirting(DK,.42,CR,x=1.56)
    # the sides: boards behind, and in front a tall window as glasshouses have them
    wz,ww,w0,w1=-.36,.66,1.02,2.42; win=lambda x:None if abs(x-wz)>=ww else (w0,w1-.36+.36*math.sqrt(max(0,1-((x-wz)/ww)**2)))
    for s in (-1,1):
        side_wall(SD,s,ev,hole=win,w=.31); X=s*3.52; e=[(X,w0+.015,wz-ww),(X,w1-.36,wz-ww)]+[(X,w1-.36+.36*math.sin(a),wz-ww*math.cos(a)) for a in [k/14*math.pi for k in range(1,14)]]+[(X,w1-.36,wz+ww),(X,w0+.015,wz+ww)]
        tube(G_,e,.062,8,1); box(G_,.26,.08,2*ww+.24,(X-s*.03,w0-.02,wz),r=.012)
        [rod_box(G_,(X,w0+.021,wz+a),(X,win(wz+a)[1],wz+a),.045,.045) for a in (-ww/3,ww/3)]; [rod_box(G_,(X,y,wz-ww),(X,y,wz+ww),.045,.045) for y in (1.50,1.98)]
    # the roof: white bars and the sky
    zs=(-2.56,-1.92,-1.28,-.64,.0); up=lambda x:rg-(rg-ev)*abs(x)/3.62
    rod_box(G_,(-3.62,ev+.04,-2.60),(3.62,ev+.04,-2.60),.15,.16); [rod_box(G_,(s*3.55,ev+.04,-2.7),(s*3.55,ev+.04,.12),.15,.14) for s in (-1,1)]; rod_box(G_,(0,rg+.02,-2.72),(0,rg+.02,.12),.16,.13)
    for z in zs: [rod_box(G_,(0,rg,z),(s*3.62,ev,z),.075,.095) for s in (-1,1)]
    for s in (-1,1): [rod_box(G_,(s*x,up(x)+.03,-2.7),(s*x,up(x)+.03,.1),.05,.05) for x in (1.2,2.4)]
    for x in (-2.4,-1.2,0,1.2,2.4): rod_box(G_,(x,ev,-2.6),(x,up(x),-2.6),.065,.065)
    rod_box(G_,(-1.85,3.78,-2.6),(1.85,3.78,-2.6),.055,.055)
    # wattle in bloom climbs up round the way out, and hangs in from the roof
    group('green'); R0=hw+.17; along=lambda t:(cx-R0,sp*t/.24) if t<.24 else (cx+R0,sp*(1-t)/.24) if t>.76 else (cx-math.cos((t-.24)/.52*math.pi)*R0,sp+math.sin((t-.24)/.52*math.pi)*R0)
    tube(mat('#7d6248','bark',.95),[(*along(.02+.96*k/30),-2.45+.03*math.sin(k*1.9)) for k in range(31)],lambda t:.030-.012*abs(2*t-1),6,2)
    for k in range(64):
        t=.035+.93*(k+.5*r.random())/64; x,y=along(t); a=(t-.24)/.52*math.pi; o=Vector((-math.cos(a),math.sin(a),0)) if .24<=t<=.76 else Vector((-1 if t<.5 else 1,.25,0)); o=o*(.6 if k%3 else -.32)+Vector(((r.random()-.5)*.8,(r.random()-.35)*.7,.18*r.random())); p=Vector((x,y,-2.43)); d=.24+.13*r.random()
        wattle(r,lf,ye,p,p+o.normalized()*d,4,.23,9 if .1<t<.9 else 6,1.12)
    for x,n,w in ((-3.05,6,.8),(-2.05,4,.7),(2.35,4,.7),(3.05,6,.8)):
        for i in range(n): a=Vector((x+(r.random()-.5)*w,0,-1.28-.05*r.random())); a.y=up(a.x)-.03; b=a+Vector(((r.random()-.5)*.35,-(.34+.40*r.random()),.12*r.random())); wattle(r,lf,ye,a,b,6,.27,17,1.2)
    for i in range(7): a=Vector((-1.2+2.4*i/6+.2*(r.random()-.5),0,-1.92)); a.y=up(a.x)-.03; wattle(r,lf,ye,a,a+Vector(((r.random()-.5)*.35,-.34-.28*r.random(),.1)),6,.27,15,1.2)
    group('room'); medals(-2.60,2.36,-2.56,WD,5,1.4)
    # THE TRAMPOLINE, on six legs, with a net up to the ears, and a ball that can't stop
    tx,tz,R_,h=2.90,-1.93,.50,.74; bl=mat('#2f7fc2','cord',.75); wh=mat('#fffaf0','cord',.8); fo=mat('#ffcf2e','cord',.7); nt=mat('#f4f7f2',None,.8,glow=.12); A=[k/6*TAU+HP/3 for k in range(6)]; P=lambda a,y,k=1:(tx+math.cos(a)*R_*k,y,tz+math.sin(a)*R_*k)
    ring(st,R_,.026,(tx,h,tz),(HP,0,0),u=48,v=8); n=24
    for i in range(n):      # the pad that covers the springs, blue and white
        a0,a1=i/n*TAU,(i+1)/n*TAU; lathe(wh if i%4==0 else bl,[(R_+.045,h-.035),(R_+.05,h+.02),(R_-.02,h+.052),(R_-.13,h+.03),(R_-.135,h+.008)],(tx,0,tz),(0,-a0,0),seg=3,arc=TAU/n+.004,vary=0)
    lathe(mat('#263140','linen',.92),[(R_-.12,h+.012),(.2,h-.002),(0,h-.006)],(tx,0,tz),seg=40); lathe(mat('#ffcf2e','linen',.9),[(.17,h+.004),(.13,h+.003)],(tx,0,tz),seg=32,vary=0)
    for a in A: rod(st,P(a,h),P(a,.02,1.05),.021,8); ball(mat('#2b3038',None,.7),.034,P(a,.03,1.05),(1,.8,1),u=9,v=6); rod(fo,P(a,h+.03),P(a,1.86),.035,9); ball(bl,.055,P(a,1.90),u=12,v=8)
    ring(st,R_*1.02,.017,(tx,.20,tz),(HP,0,0),u=40,v=6); ring(st,R_,.015,(tx,1.84,tz),(HP,0,0),u=44,v=6)
    N=26
    for i in range(N):      # the net: ropes that cross
        for s in (-1,1): tube(nt,[P(i/N*TAU+s*k/8*.62,h+.05+(1.84-h-.05)*k/8,.995) for k in range(9)],.0055,3,1,caps=False,vary=0)
    fl=[mat(c,None,.65) for c in ('#ee5f52','#ffcf2e','#4aa8ec','#fffaf0')]
    for i in range(18):     # little flags round the top
        a=(i+.5)/18*TAU; c,e=math.cos(a),math.sin(a); t=Vector((-e,0,c)); o=Vector((tx+c*(R_+.043),1.838,tz+e*(R_+.043))); bm=bmesh.new(); V=[bm.verts.new(v) for v in (o-t*.062,o+t*.062,o+Vector((c*.02,-.15,e*.02)))]; bm.faces.new(V if i%1==0 else V[::-1]); pour(bm,fl[i%4],smooth=False,vary=0)
    # its ladder, and on the wall how high he came: the last mark is past the end of the measure
    la=1.20; d=Vector((math.cos(la),0,math.sin(la))); t=Vector((-d.z,0,d.x)); foot=Vector((tx,.02,tz))+d*(R_+.14); top=Vector((tx,h+.03,tz))+d*(R_+.035); [rod_box(WD,foot+t*s*.13,top+t*s*.13,.035,.055) for s in (-1,1)]; [rod_box(WD,foot.lerp(top,k)-t*.13,foot.lerp(top,k)+t*.13,.03,.07) for k in (.25,.52,.79)]
    group('hop'); [lathe(mat(('#ee5f52','#fffaf0','#4aa8ec','#fffaf0','#f7c531','#fffaf0')[k],None,.35,coat=.6),[(.15*math.sin(t),-.15*math.cos(t)) for t in [i/14*math.pi for i in range(15)]],(0,0,0),(.4,k*TAU/6,.5),seg=6,arc=TAU/6,vary=0) for k in range(6)]; group('room')
    ZL=-1.28; [lantern((x,2.78,ZL),'#ffc928',up(x)-2.78-.05) for x in (-1.75,1.72)]
    turntable(mat('#f1e2c2','wood',.55),mat('#6f9d57','wood',.5),mat('#ffcf33',None,.5),True); rug_round('#6fa857','#fffaf0','#ffcf33')
    # the garden path, over the yard's own grass (yards.py): its ground, a little higher
    fall=lambda d:.17*(d-7)**2/(d-2) if d>7 else 0; gy=lambda x,z:-.17-fall(math.hypot(x,z-4))
    for i in range(19):
        z=-3.28-.37*i; c=cx+.42*(i/12)**2
        for k in range(3): w=.76; x=c+(k-1)*w; y=max(gy(x,z)+.075,-.045-.055*i) if i<4 else gy(x,z)+.075; box((F1,F2,F3)[(i+k*2)%3],w-.03,.30,.345,(x,y-.15,z),(-.10-.012*i,.05*(r.random()-.5),0),r=.02,vary=.14)
    for s in (-1,1): bx=cx+s*1.62; bz=-3.75; by=gy(bx,bz); ball(mat('#4f8544','grass',.95),.36,(bx,by+.30,bz),u=16,v=11,vary=0); tuft(mat('#6fa04c',None,.7),(bx,by+.30,bz),.36,120,.13,.07,up=.1)
    return dict(wide=True,floor='#d9b88a',sky=('#74c2f0','#eaf7f2'),suncol='#ffeac6',lamps=[(-1.75,2.73,ZL+.1,10,'#ffe2a0'),(1.72,2.73,ZL+.1,10,'#ffe2a0')],sun=3.2,air=1.05,pivot=dict(hop=(tx,h+.17,tz-BACK)),move=dict(hop=dict(hop=.62)))
