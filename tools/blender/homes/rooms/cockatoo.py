"""Sunny: a painted nesting box by the sea. A cockatoo is proud of the crest: a salon, just for the hair.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
def make():
    W=mat('#fbf6e9','wood',.7); S=mat('#f1ead8','wood',.75); R=mat('#f6d873','wood',.7); B=mat('#2D92CE','wood',.55); Y=mat('#f2b81f','wood',.5); F=mat('#d9b582','wood',.65)
    floor_boards(F); birdhouse(W,S,R,B,Y,win=(-.75,1.66,.40)); skirting(B,.42,Y)
    medals(-2.5,2.62,-2.57,mat('#c9975c','wood',.6),5,1.4)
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
    lamp=swinging((-2.3,3.3,-1.2),'#2D92CE',.25); lantern((1.95,3.0,-1.2),'#2D92CE',.78)
    turntable(mat('#f3ead6','wood',.6),mat('#2D92CE','wood',.5),mat('#f2b81f',None,.5),True); rug_round('#f2b81f','#fffaf0','#5db4e4')
    return dict(wide=True,floor='#d9b582',lamps=[(x0,1.5,-1.95,10,'#ffdf9a'),(-2.3,3.25,-1.1,10,'#ffd99a'),(1.95,2.95,-1.1,10,'#ffd99a')],sky=('#5fb4ee','#cfeafa'),sun=3.3,air=1.1,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.05,pace=1.7,z=1)))
