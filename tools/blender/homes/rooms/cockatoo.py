"""Sunny: a painted nesting box by the sea. A cockatoo is proud of the crest: a salon, just for the hair."""
from kit import *
def tool(x,y,z,kind):
    """the salon's sign: comb, scissors, brush. Never a face: nobody hangs up pictures of themselves here (the owner, 26 Dec 2026)"""
    if kind==0:
        m=mat('#ee5f7c',rough=.4,coat=.4); box(m,.30,.075,.03,(x,y+.075,z),r=.012,seg=2)
        for i in range(8): box(m,.017,.17,.02,(x-.133+.038*i,y-.03,z),r=.004)
    elif kind==1:
        st=mat('#dfe5ec',rough=.25,metal=.7); g=mat('#2D92CE',rough=.45,coat=.3)
        for q in (-1,1):
            d=Vector((q*.30,.95,0)).normalized(); o=Vector((x,y-.015,z+q*.008)); a=o+d*.19; b=o-d*.09; n=Vector((d.y,-d.x,0))*.020
            plate(st,[tuple((o-d*.03-n-Vector((x,y,0)))[:2]),tuple((o-d*.03+n-Vector((x,y,0)))[:2]),tuple((a+n*.15-Vector((x,y,0)))[:2]),tuple((a-n*.15-Vector((x,y,0)))[:2])],.014,(x,y,z+q*.008))
            tube(g,[o-d*.02,b],lambda t:.013,8,3); ring(g,.045,.014,(b.x-q*.018,b.y-.036,z+q*.008),u=18,v=7)
        ball(g,.015,(x,y-.015,z+.022),(1,1,.6),u=10,v=6)
    else:
        m=mat('#35b5a5',rough=.4,coat=.4); w=mat('#fffdf6',rough=.7); ball(m,.105,(x,y+.055,z),(.78,1.05,.22),u=22,v=12); box(m,.034,.17,.028,(x,y-.115,z),r=.014,seg=3)
        for i in range(5):
            for k in range(3): ball(w,.0095,(x-.04+.04*k,y-.005+.03*i,z+.024),(1,1,.8),u=7,v=5)
def make():
    W=mat('#fbf6e9','wood',.7); S=mat('#f1ead8','wood',.75); R=mat('#f6d873','wood',.7); B=mat('#2D92CE','wood',.55); Y=mat('#f2b81f','wood',.5); F=mat('#d9b582','wood',.65)
    floor_boards(F); birdhouse(W,S,R,B,Y)
    box(B,1.75,.42,.05,(-2.67,.21,-2.54),r=.01); box(B,1.75,.42,.05,(2.66,.21,-2.54),r=.01)
    medals(-2.5,2.62,-2.57,mat('#c9975c','wood',.6),5,1.4)
    # the salon's sign, in three frames
    for i,x in enumerate((-3.14,-2.63,-2.12)): frame(Y,mat(('#bfe3f5','#cfeede','#ffd9cf')[i],None,.8),x,1.95-.0*i,-2.53,.36,.42,.05); tool(x,1.95,-2.515,i)
    # THE SALON: table, a mirror with lamps, everything for a crest
    T0=mat('#fffaf0','wood',.45,coat=.3); x0=2.62
    box(T0,1.62,.08,.62,(x0,.82,-2.2),r=.03,seg=2); box(B,1.5,.26,.5,(x0,.66,-2.22),r=.03,seg=2)
    for a in (-.38,.38): box(T0,.62,.18,.03,(x0+a,.66,-1.96),r=.02,seg=2); ball(Y,.03,(x0+a,.66,-1.93),u=10,v=7)
    for a in (-1,1):
        for b in (-1,1): cyl(T0,.035,.05,.54,(x0+a*.68,.27,-2.2+b*.2),seg=12)
    my=1.52; cyl(mat('#dfeaf2',rough=.03,metal=1),.5,.5,.03,(x0,my,-2.44),(HP-.05,0,0),seg=44); ring(Y,.56,.075,(x0,my,-2.44),(-.05,0,0),u=44,v=8); box(Y,.3,.16,.1,(x0,.93,-2.42),r=.02)
    for i in range(12): a=i/12*TAU; ball(mat('#ffe7b0',glow=6),.05,(x0+math.sin(a)*.56,my+math.cos(a)*.56,-2.37+.0*i),u=12,v=8)
    crestc=lambda x,z,c,h,r=.075:(cyl(mat(c,rough=.3,coat=.6),r,r,h,(x,.86+h/2,z),seg=18,bev=.02),lathe(mat('#e6e9ee',rough=.3,metal=.6),[(r*.95,0),(r*.6,.05),(r*.45,.06),(r*.45,.12),(0,.125)],(x,.86+h,z),seg=16),cyl(mat('#fffdf4',None,.5),r+.002,r+.002,h*.3,(x,.86+h*.5,z),seg=18,bev=0))
    crestc(1.92,-2.12,'#ee5f7c',.4); crestc(2.11,-2.02,'#35b5a5',.32); crestc(3.2,-2.16,'#7c6bd6',.44,.085)
    # the comb, large as a rake, and the dryer on its hook
    cb=mat('#ee5f52',rough=.35,coat=.5); box(cb,.6,.07,.035,(2.78,.96,-1.95),(-.9,.18,.0),r=.015,seg=2)
    for i in range(12): a=-.27+.54*i/11; box(cb,.018,.17,.02,(2.78+a*.98,.90,-1.87-a*.18),(-.9,.18,0),r=0)
    dr=mat('#f7c722',rough=.3,coat=.7); q=(3.22,1.62,-2.2)
    lathe(dr,[(0,-.2),(.09,-.18),(.135,-.06),(.13,.06),(.085,.17),(.075,.28)],q,(0,0,HP),seg=20); cyl(mat('#3a4657',rough=.5),.088,.088,.05,(q[0]-.29,q[1],q[2]),(0,0,HP),seg=18); tube(dr,[(q[0]+.02,q[1]-.09,q[2]),(q[0]+.05,q[1]-.24,q[2]),(q[0]+.03,q[1]-.36,q[2])],.045,10,4); tube(mat('#3a4657',rough=.6),[(q[0]+.03,q[1]-.36,q[2]),(q[0]+.12,q[1]-.6,q[2]),(q[0]-.02,q[1]-.75,q[2]+.02)],.014,6,5); rod(B,(3.22,1.8,-2.55),(3.22,1.8,-2.15),.025,7)
    # a stool with a cushion, and a towel over the side wall
    group('x-stool')   # loose: can be left out (sold as a furnishing)
    cyl(mat('#e6e9ee',rough=.25,metal=.9),.03,.03,.45,(-2.95,.28,-1.5),seg=10); lathe(mat('#e6e9ee',rough=.25,metal=.9),[(.24,0),(.23,.03),(.05,.06),(0,.06)],(-2.95,.0,-1.5),seg=22); lathe(mat('#ee5f7c','leather',.45,coat=.2),[(.001,-.08),(.24,-.08),(.28,-.02),(.27,.05),(.2,.09),(0,.1)],(-2.95,.55,-1.5),seg=26)
    group('room')
    lamp=swinging((-2.3,3.3,-1.2),'#2D92CE',.7); lantern((1.95,3.0,-1.2),'#2D92CE',.9)
    ball(mat('#fff3e2',rough=.5),.11,(3.0,.05,.7),(1.2,.6,1),u=12,v=8)
    turntable(mat('#f3ead6','wood',.6),mat('#2D92CE','wood',.5),mat('#f2b81f',None,.5),True); rug_round('#f2b81f','#fffaf0','#5db4e4')
    group('far'); Y=seaview('#1a78c2',-3.3,-14,1.45,rough=.4); sheet(mat('#ead7a6','sand',.95),lambda u,v:((u-.5)*60,-2.2-1.5*v+.12*math.sin(u*40),-7-8*v),40,4,vary=0)
    hills('#4f9a6c',-70,Y(-70)+.3,1.3,2,4,140,haze=.15); r=random.Random(3)
    for x,y,z,s,a,b,c in ((-1.25,.35,-13,1.35,'#fbf6e9','#ee5f52','#2D92CE'),(1.95,1.25,-15,1.3,'#a7dcd2','#2f7f8f','#f2b81f'),(.45,-.7,-19,1.2,'#ffd3c4','#2D92CE','#fffaf0'),(-6,1.5,-15,2,'#ffe7a8','#35b5a5','#ee5f52')): small_birdhouse(x,y,z,s,a,b,c,8)
    puff(-3,1.5,-74,3.0); puff(7,4.5,-76,3.8); puff(-12,14,-74,4); puff(20,12,-74,4)
    return dict(floor='#d9b582',lamps=[(x0,1.5,-1.95,10,'#ffdf9a'),(-2.3,3.25,-1.1,10,'#ffd99a'),(1.95,2.95,-1.1,10,'#ffd99a')],sky=('#5fb4ee','#cfeafa'),sun=3.3,air=1.1,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.05,pace=1.7,z=1)))
