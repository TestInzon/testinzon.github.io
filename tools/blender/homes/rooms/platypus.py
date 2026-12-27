"""Paddy: a stone boathouse by the river, half of it a dive shop. A platypus spends the day under water: here with the full kit.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
def make():
    ST=mat('#a9aaa2','stone',.9); MO=mat('#6f6c62','stone',.95); S=mat('#97988f','stone',.9); WD=mat('#8a5a34','old',.75); F=mat('#a87a4e','old',.75); BL=mat('#3b7fa6','wood',.55); Y=mat('#f2c230',rough=.35,coat=.5)
    floor_boards(F); ar=arch_hole(-.05,1.5,1.35,.92); top=lambda x:4.35
    masonry(ST,-3.6,3.6,-2.62,top,arch_hole(-.05,1.66,1.35,.95),mortar=None,seed=5); boards(MO,-3.6,3.6,-2.7,top,ar,w=.3,gap=0,d=.16,vary=0,behind=True); archstones(mat('#c3bfae','stone',.9),-.05,1.5,1.35,-2.5,13,.32,.4,rise=.92)
    for s in (-1,1): masonry(S,-2.6,.5,0,lambda x:3.3,lambda x:None,M=Matrix.Translation((s*3.6,0,0)) @ Matrix.Rotation(-HP,4,'Y'),seed=8+s); boards(MO,-2.6,.5,0,lambda x:3.3,M=Matrix.Translation((s*3.6,0,0)) @ Matrix.Rotation(-HP,4,'Y'),w=.6,d=.12,gap=0,vary=0,behind=True)
    # beams and a boarded ceiling
    for x in (-2.9,-1.0,1.0,2.9): rod_box(WD,(x,4.3,-2.75),(x,4.42,-.4),.2,.18)
    rod_box(WD,(-3.8,4.24,-2.5),(3.8,4.24,-2.5),.22,.2); rod_box(BL,(-3.9,4.5,-.45),(3.9,4.5,-.45),.3,.16)
    for i in range(20): box(mat('#9c6b40','old',.8),.37,.06,2.4,(-3.7+.39*i,4.56,-1.6),r=.01)
    # the slipway into the river, with rails for a boat (or a car)
    for i in range(15): box(mat('#b58a5c','old',.75),2.5,.08,.36,(-.05,.0-.055*i,-2.8-.39*i),(.14,0,0),r=.014,vary=.18)
    for s in (-1,1): rod_box(mat('#7d8794',rough=.4,metal=.8),(-.05+s*.8,.07,-2.75),(-.05+s*.8,-.75,-8.4),.05,.07); rod(WD,(-.05+s*1.4,-1.6,-3.6),(-.05+s*1.4,.95,-3.6),.1,10); rod(WD,(-.05+s*1.42,-1.8,-6.2),(-.05+s*1.42,.45,-6.2),.1,10); tube(mat('#d9bf8f','thatch',.95),[(-.05+s*1.4,.8,-3.6),(-.05+s*1.41,.35,-4.9),(-.05+s*1.42,.3,-6.2)],.035,7,5)
    ring(mat('#e8414f',None,.6),.2,.065,(1.36,.5,-3.48),u=26,v=9); [ring(mat('#ffffff',None,.6),.2,.068,(1.36,.5,-3.48),(0,0,a),u=5,v=9,arc=.6) for a in (0,HP,math.pi,-HP)]
    medals(-2.6,2.72,-2.5,mat('#8a5a34','wood',.6),5,1.4)
    # THE KIT: a wet suit on a hanger (with room for a flat tail)
    bk=mat('#4b5768','cord',.85); tl=mat('#27a7a0','cord',.8); st=mat('#d5dae1',rough=.2,metal=.95); hx,hz=2.62,-2.30
    rod(WD,(1.98,2.62,-2.24),(3.26,2.62,-2.24),.045,10); [rod(WD,(x,2.62,-2.24),(x,2.72,-2.6),.04,8) for x in (2.04,3.20)]
    # it hangs before a board of its own, like a great catch
    for i in range(6): box(mat('#c9a06a','wood',.7),.218,2.16,.05,(2.075+.22*i,1.62,-2.44),r=.008,tone=.92+.03*(i%3))
    [box(BL,1.46,.09,.08,(2.625,y_,-2.43),r=.015) for y_ in (.52,2.74)]; [box(BL,.09,2.3,.084,(x,1.63,-2.43),r=.015) for x in (1.93,3.32)]
    tube(st,[(hx,2.7,hz+.06),(hx+.045,2.66,hz+.06),(hx,2.6,hz+.06),(hx,2.5,hz+.03)],.012,6,5); tube(WD,[(hx-.26,2.38,hz),(hx,2.5,hz),(hx+.26,2.38,hz)],.025,7,4)
    lathe(bk,[(.0,1.02),(.09,1.0),(.13,.96),(.27,.86),(.30,.7),(.29,.35),(.33,.12),(.30,.0),(.0,-.02)],(hx,1.42,hz),scl=(1,1,.5),seg=26); lathe(tl,[(.302,.42),(.306,.44),(.306,.62),(.304,.64)],(hx,1.42,hz),scl=(1,1,.52),seg=26)
    for s in (-1,1): tube(bk,[(hx+s*.22,2.26,hz),(hx+s*.36,2.1,hz),(hx+s*.42,1.86,hz+.02)],lambda t:.085-.02*t,10,4,flat=.8); lathe(tl,[(.075,0),(.078,.03),(.075,.06)],(hx+s*.425,1.84,hz+.02),(0,0,s*.2),seg=14); tube(bk,[(hx+s*.15,1.46,hz),(hx+s*.17,1.2,hz),(hx+s*.18,1.05,hz+.01)],lambda t:.12-.02*t,12,3,flat=.8); lathe(tl,[(.103,0),(.106,.03),(.103,.06)],(hx+s*.18,1.03,hz+.01),scl=(1,1,.8),seg=14)
    tube(mat('#f2c230',None,.5),[(hx,1.42+h,hz+d) for h,d in ((.12,.172),(.35,.155),(.42,.163),(.63,.165),(.70,.157),(.86,.142),(.96,.073))],.012,6,1)   # the zip goes over the belly and the belt
    lamp=swinging((-1.28,3.2,-1.5),'#3b7fa6',1.3); [box(MO,.12,3.6,.22,(s*3.66,1.7,-2.68),r=0) for s in (-1,1)]; lantern((1.95,3.05,-1.2),'#3b7fa6',1.45)
    turntable(mat('#b98a5c','old',.7),mat('#3b7fa6','wood',.5),mat('#f2c230',None,.5),True); rug_round('#3b7fa6','#f6ecd2','#27a7a0')
    return dict(wide=True,floor='#a87a4e',lamps=[(-1.28,3.15,-1.4,13,'#ffd99a'),(1.95,3.0,-1.1,13,'#ffd99a')],sun=3.5,air=1.1,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.06,pace=1.8,z=1)))
