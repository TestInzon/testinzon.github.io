"""Kiki: a nesting box with a stage in it. A kookaburra laughs all day: here others laugh too.
One great piece stays (the owner, 26 Dec 2026: "Allow only 1 major signature piece on the room for each avatar's garage"); the rest is sold in the shop: tools/blender/furnish/from_homes.py"""
from kit import *
def curtain(m,x0,x1,y0,y1,z,side,tie,**k):
    n=7
    def f(u,v):
        w=1-.64*math.sin(math.pi*min(1,(1-v)/.62)/2)**2 if v>.38 else .36+.07*((.38-v)/.38); a=x0+(x1-x0)*(u*w if side<0 else 1-(1-u)*w); return (a,y0+(y1-y0)*v,z+.055*math.sin(u*n*TAU)*(.6+.4*w)+.05)
    sheet(m,f,70,16,uvs=(2,2),vary=0)
    yt=y0+(y1-y0)*.38; ring(tie,.17,.035,((x0+.17) if side<0 else (x1-.17),yt,z+.05),(HP,0,0),(1.3,.8,1),u=20,v=6)
def make():
    W=mat('#c98f58','wood',.7); S=mat('#b57c49','wood',.75); R=mat('#a5673a','wood',.7); B=mat('#7a4226','wood',.6); Y=mat('#e0b070','wood',.5); F=mat('#c0844e','wood',.6)
    floor_boards(F); birdhouse(W,S,R,B,Y)
    skirting(B,.86,mat('#e8b43a',rough=.3,metal=.8),1.86)
    red=mat('#b8262c','cord',.95); gold=mat('#e8b43a',rough=.3,metal=.8)
    # curtains beside the round hole, held back, and a pelmet over it
    curtain(red,-2.02,-.05,.02,3.42,-2.36,-1,gold); curtain(red,-.05,1.92,.02,3.42,-2.36,1,gold)
    sheet(red,lambda u,v:(-2.08+4.06*u,3.62-.42*v-.17*abs(math.sin(u*5*math.pi))*v,-2.2+.03*math.sin(u*60)*v),90,5,uvs=(3,.4),vary=0); tube(gold,[(-2.08+4.06*i/60,3.62-.42-.17*abs(math.sin(i/60*5*math.pi)),-2.19) for i in range(61)],.022,5,1); rod(gold,(-2.25,3.64,-2.24),(2.15,3.64,-2.24),.05,10); [ball(gold,.085,(x,3.64,-2.24),u=12,v=8) for x in (-2.25,2.15)]
    medals(-2.82,2.42,-2.57,mat('#8a5230','wood',.6),5,1.2)
    # THE STAGE: a round platform with bulbs, a microphone and a stool with a glass of water
    x0,z0=3.34,-2.38; R0=1.0; lathe(mat('#8a4a2c','wood',.5,coat=.3),[(R0,0),(R0,.17),(R0-.02,.2),(.0,.2)],(x0,0,z0),seg=48); ring(gold,R0,.02,(x0,.19,z0),(HP,0,0),u=48,v=6)
    for i in range(10): a=-HP-.1+i/9*(HP+.25); ball(mat('#ffe6ac',glow=6),.04,(x0+math.sin(a)*(R0+.01),.09,z0+math.cos(a)*(R0+.01)),u=8,v=6)
    st=mat('#d5dae1',rough=.2,metal=.95); bk=mat('#23262d',rough=.6); mx=2.72; mz=-1.98
    lathe(bk,[(.17,0),(.165,.025),(.03,.045),(0,.045)],(mx,.2,mz),seg=22); rod(st,(mx,.22,mz),(mx,1.42,mz),.018,9); rod(st,(mx,1.42,mz),(mx+.03,1.52,mz+.05),.022,8)
    c=(mx+.05,1.66,mz+.09); lathe(st,[(0,-.17),(.07,-.165),(.105,-.12),(.112,0),(.105,.10),(.06,.165),(0,.175)],c,(.3,0,-.15),seg=20); [ring(bk,.112,.008,(c[0]+q*.012,c[1]+q*.082,c[2]+q*.024),(HP+.3,.15,0),u=20,v=5) for q in (-1,0,1)]
    Mi=T(c,(.3,0,-.15))   # the bars follow the round head, all the way down
    for i in range(14): a=i/14*TAU; tube(bk,[Mi @ Vector((r_*math.sin(a),h,r_*math.cos(a))) for h,r_ in ((-.13,.102),(-.115,.110),(-.06,.1135),(0,.1155),(.06,.1115),(.1,.1085),(.12,.096))],.006,4,1)
    tube(bk,[(mx,1.4,mz-.02),(mx+.06,.9,mz-.06),(mx-.05,.4,mz-.05),(mx+.2,.215,mz+.1),(mx+.5,.215,mz+.35),(mx+.3,.21,mz+.55)],.013,5,8)
    sx,sz=3.12,-2.2; [rod(mat('#5e3420','wood',.5),(sx+.17*math.cos(a),.2,sz+.17*math.sin(a)),(sx+.1*math.cos(a),.86,sz+.1*math.sin(a)),.022,7) for a in (.6,2.2,3.7,5.3)]; cyl(mat('#8a4a2c','wood',.5),.19,.19,.05,(sx,.88,sz),seg=22); ring(mat('#5e3420','wood',.5),.145,.012,(sx,.48,sz),(HP,0,0),u=18,v=5)
    cyl(mat('#cfeaf5',None,.05,coat=.6),.06,.05,.17,(sx+.03,.99,sz+.03),seg=14)
    # the lamp that shines on whoever tells the joke
    q=Vector((1.2,3.65,-.75)); d=(Vector((2.6,1.2,-1.9))-q).normalized(); rod(bk,q,q+Vector((0,.6,0)),.02,6); tube(bk,[q-d*.12,q+d*.02,q+d*.26],lambda t:.07+.075*t,16,2,caps=True); ball(mat('#fff1c4',glow=12),.12,q+d*.235,(1,1,1),u=12,v=8)
    lamp=swinging((-2.45,3.2,-1.0),'#7a4226',.28)
    turntable(mat('#d7a066','wood',.55),mat('#7a4226','wood',.5),mat('#4f93c4',None,.5),True); rug_round('#a0432e','#f6e3c0','#4f93c4')
    return dict(wide=True,floor='#c0844e',lamps=[(2.5,1.9,-1.1,10,'#ffe7b0'),(2.55,2.5,-1.6,12,'#ffe2a0'),(-2.45,3.15,-.9,12,'#ffd99a')],sun=3.2,air=1.0,pivot=dict(lamp=lamp),move=dict(lamp=dict(sway=.055,pace=1.7,z=1)))
