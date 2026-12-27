"""Maggie: a black and white nesting box. A magpie loves what shines: a museum, with a spoon as its great work.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
GOLD=lambda:mat('#e6ab2e',rough=.24,metal=.95)
def spoon(m,x,y,z,s,q=0):
    M=T((x,y,z),(0,0,q),s); bm=None
    ball(m,.16,Vector((x,y,z))+Vector((-math.sin(q)*.24,math.cos(q)*.24,0))*s,(.72*s,1.0*s,.26*s),(0,0,q),u=20,v=12); tube(m,[(0,.1,0),(0,-.05,.015),(0,-.3,.0),(0,-.36,0)],lambda t:.018+.022*max(0,t-.45)*1.6,8,5,flat=.6,M=M)
def make():
    W=mat('#f3f1ea','wood',.7); K=mat('#2c3139','wood',.6); S=mat('#dfdcd3','wood',.75); R=mat('#3a4049','wood',.7); G_=mat('#d9a441','wood',.4,coat=.3); F=mat('#a5764d','wood',.5,coat=.15)
    floor_boards(F); birdhouse(W,S,R,K,K,win=(-.75,1.66,.40)); skirting(K,.30,G_,1.74); gold=GOLD(); sil=mat('#e9edf2',rough=.12,metal=1); bl=mat('#24405f','cord',.95); rd=mat('#8f2f3a','cord',.95)
    medals(-2.55,2.62,-2.57,mat('#a9784a','wood',.6),5,1.4)
    # THE SPOON, hung like an old master, with a lamp of its own
    frame(gold,bl,2.62,1.92,-2.5,.74,1.16,.11); spoon(sil,2.62,1.92,-2.45,1.42,.0); rod(gold,(2.44,2.74,-2.28),(2.80,2.74,-2.28),.035,10); rod(gold,(2.62,2.74,-2.28),(2.62,2.77,-2.52),.013,6); box(mat('#fffaf0',None,.6),.26,.09,.015,(2.62,1.14,-2.55),r=0)
    # a rope, so that nobody comes too near
    P=(1.95,2.66,3.36); [(lathe(gold,[(.13,0),(.125,.03),(.03,.05),(.022,.09),(.022,.84),(.05,.88),(.05,.93),(.0,.97)],(x,0,-2.04),seg=16)) for x in P]
    for a,b in zip(P,P[1:]): tube(mat('#a8283a','cord',.95),[(a,.84,-2.04),(a+.12,.72,-2.02),((a+b)/2,.6,-2.0),(b-.12,.72,-2.02),(b,.84,-2.04)],.034,9,5)
    lamp=swinging((-2.3,3.1,-1.2),'#2c3139',.46); lantern((1.2,3.35,-1.2),'#2c3139',.88)
    turntable(mat('#ecebe6','wood',.5),mat('#2c3139','wood',.45),mat('#e6ab2e',rough=.4,metal=.5),True); rug_round('#2c3139','#f6f3ea','#4aa8ec')
    return dict(wide=True,floor='#a5764d',sky=('#f0b48f','#ffe9cf'),lamps=[(2.62,2.6,-2.0,8,'#ffe0a0'),(-2.3,3.05,-1.1,12,'#ffe0b0'),(1.2,3.3,-1.1,8,'#ffe0b0')],sun=3.1,air=1.0,suncol='#ffe3bd',pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.055,pace=1.8,z=1)))
