"""Things for the home. Each is made at 0,0,0: feet on the floor, front to +z. On a wall: its middle at 0,0,0, back against z=0. From the ceiling: hangs down from 0,0,0."""
from kit import *
import bpy
def picture(path,w,h,pos,rot=(0,0,0)):
    m=bpy.data.materials.new('pic'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(path); u=N.new('ShaderNodeUVMap'); u.uv_map='T'; L.new(u.outputs[0],t.inputs[0]); B=N['Principled BSDF']; B.inputs['Roughness'].default_value=.6
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*lin('#d9c39a'),1); L.new(t.outputs[0],mx.inputs[7]); L.new(t.outputs[1],mx.inputs[0]); mu=N.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; mu.inputs[7].default_value=(*lin('#f6dfb4'),1); L.new(mx.outputs[2],mu.inputs[6]); L.new(mu.outputs[2],B.inputs['Base Color'])
    bm=bmesh.new(); V=[bm.verts.new(p) for p in ((-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0))]; bm.faces.new(V); g=G[CUR[0]]; n0=len(g['uv']); pour(bm,m,T(pos,rot),vary=0,smooth=False); g['uv'][n0:]=[(0,0),(1,0),(1,1),(0,1)]; MATS[('pic',path)]=m
gold=lambda:mat('#e8ae2a',rough=.25,metal=.9)
def wob(R,fn,seg=40,rows=8): pass
# ---- rugs ----
def rug_plain(a,b,c,r=1.3):
    for i,(k0,k1,col) in enumerate([(1,.82,a),(.82,.64,b),(.64,.42,c),(.42,.2,b),(.2,0,a)]): lathe(mat(col,'knit',.95),[(r*k0,.012),(r*k0-.02,.026),(r*k1,.026)],seg=48,along=0,sharp=0)
def rug_cloud():
    """one soft pillow in the shape of a cloud: low and even where somebody stands, round at the rim, without a gap between its puffs"""
    L=((0,0,.95),(-.8,.1,.62),(.8,.05,.66),(-.35,-.42,.62),(.4,-.45,.6),(-.45,.42,.58),(.38,.42,.62),(-1.15,.0,.36),(1.2,.1,.36)); q=.92; top=.095
    def rim(a):
        R=0; c,s=math.cos(a),math.sin(a)/q
        for x,z,r in L: z/=q; A=c*c+s*s; b=c*x+s*z; d=b*b-A*(x*x+z*z-r*r); R=max(R,(b+math.sqrt(d))/A) if d>0 else R
        return R
    n=132; rims=[rim(i*TAU/n) for i in range(n)]
    def high(x,z,d):
        h=sum(max(0,1-((x-a)**2+((z-b)/q)**2)/(r*r))**5 for a,b,r in L)**(1/9)      # the puffs, melted into one
        return top*math.sqrt(max(0,1-(1-min(1,d/.17))**2))*(.30+.70*min(1,h*1.04))
    def near(x,z): a=math.atan2(z,x)%TAU/TAU*n; k=int(a); R=rims[k%n]+(rims[(k+1)%n]-rims[k%n])*(a-k); return R-math.hypot(x,z)
    D=(0,.006,.02,.045,.08,.125,.18); T_=(.80,.6,.4,.2); bm=bmesh.new(); rows=[]
    for d in D: rows.append([(math.cos(i*TAU/n)*(rims[i]-d),math.sin(i*TAU/n)*(rims[i]-d),d) for i in range(n)])
    for t in T_: rows.append([(math.cos(i*TAU/n)*(rims[i]-.18)*t,math.sin(i*TAU/n)*(rims[i]-.18)*t,rims[i]-(rims[i]-.18)*t) for i in range(n)])
    V=[[bm.verts.new((x,high(x,z,d),z)) for x,z,d in r] for r in rows]; mid=bm.verts.new((0,high(0,0,1),0))
    for A,B in zip(V,V[1:]):
        for i in range(n): j=(i+1)%n; bm.faces.new((A[j],A[i],B[i],B[j]))
    for i in range(n): bm.faces.new((V[-1][(i+1)%n],V[-1][i],mid))
    pour(bm,mat('#dde7f6','knit',1),uv=lambda c,f:(c.x,c.z),vary=0)
    # it has fallen asleep: sewn on, as flat as thread, so that no foot stumbles over its face
    on=lambda x,z:high(x,z,near(x,z)); k=mat('#5b7fa8',None,.7); pk=mat('#ffc4cf',None,.8)
    def line(cx,cz,r,w,u=14): sheet(k,lambda a,b:(lambda x,z:(x,on(x,z)+.004,z))(cx+math.cos(math.pi*a)*(r+(b-.5)*w),cz+math.sin(math.pi*a)*(r+(b-.5)*w)),u,1,vary=0)
    [line(s*.3,.55,.13,.04) for s in (-1,1)]; line(0,.66,.06,.034,10)
    [sheet(pk,lambda a,b,s=s:(lambda x,z:(x,on(x,z)+.003,z))(s*.54+math.cos(TAU*a)*.1*b,.67+math.sin(TAU*a)*.08*b),20,2,vary=0) for s in (-1,1)]
def rug_wave():
    A=mat('#2f7fc2','knit',.95); B=mat('#fffaf0','knit',.95); D=mat('#6bc1e6','knit',.95); n=9; w=3.0; h=2.1
    for i in range(n):
        z0,z1=-h/2+h*i/n,-h/2+h*(i+1)/n; f=lambda u:.07*math.sin(u*TAU*3.0+i*.4)
        P=[((u-.5)*w,z0+(f(u) if i else 0)) for u in [k/36 for k in range(37)]]+[((u-.5)*w,z1+(.07*math.sin(u*TAU*3.0+(i+1)*.4) if i<n-1 else 0)) for u in [1-k/36 for k in range(37)]]
        bm=bmesh.new(); fcs=[bm.verts.new((x,.024,z)) for x,z in P]
        for k in range(36): bm.faces.new((fcs[k],fcs[73-k],fcs[72-k],fcs[k+1]))
        pour(bm,(A,B,D)[i%3],smooth=False,along=0,vary=0)
    [rod(B,(s*1.5,.015,-1.05+.0+2.1*(k+.5)/26),(s*1.62,.01,-1.05+2.1*(k+.5)/26),.014,4) for k in range(26) for s in (-1,1)]; box(mat('#29629a','knit',.95),w,.02,h,(0,.011,0),r=0)
# ---- to sit on ----
def seat_stump(top='#d9b07a',rim='#8a6340',cu='#6f9f63'):
    lathe(mat(rim,'bark',.95),[(.5,0),(.46,.1),(.42,.3),(.44,.42)],seg=26); lathe(mat(top,'wood',.7),[(.44,.42),(.42,.44),(0,.44)],seg=26,along=0); pillow(mat(cu,'linen',.95),.78,.78,.24,(0,.54,0),(HP,0,.3))
def seat_crate(a='#c79a63',cu='#2f7fc2'):
    c=mat(a,'wood',.7); [box(c,1.3,.13,.05,(0,.1+.16*k,s*.31),r=.012) for k in range(3) for s in (-1,1)]; [box(c,.05,.13,.6,(s*.63,.1+.16*k,0),r=.012) for k in range(3) for s in (-1,1)]; box(c,1.28,.04,.6,(0,.49,0),r=.01); pillow(mat(cu,'denim',.95),1.26,.62,.2,(0,.58,0),(HP,0,0)); pillow(mat('#fffaf0','linen',.95),.5,.42,.2,(-.35,.84,-.16),(-.35,0,.12))
def seat_beanbag(col='#f4695c'):
    """a sack that has given in: high at the back, a hollow to sit in"""
    m=mat(col,'cord',.95); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=48,v_segments=30,radius=1); bm.transform(Matrix.Rotation(-HP,4,'X'))
    def f(p):
        x,y,z=p; back=max(0,min(1,(-z+.25)/1.1)); back=back*back*(3-2*back); a=math.atan2(x,z); fold=1+.018*math.cos(a*8)*(1-abs(y))
        r=.98*fold; X=x*r*(1-.34*back*max(0,y)); Z=z*.92*r-.10*back*max(0,y); up=.40+.82*back; Y=(y*up if y>0 else y*.40)+.36
        d=math.hypot(X/.62,(Z-.12)/.55); Y-=.20*math.exp(-d*d*1.6)*(y>0)*y; return (X,max(.0,Y),Z)
    for v in bm.verts: v.co=f(v.co)
    pour(bm,m,vary=.02); ln=mat('#dc5549','cord',.95)
    for k in range(8):
        a=k*TAU/8+TAU/16; tube(ln,[Vector(f((math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e))))*1.004 for e in [-.35+i*.23 for i in range(9)]],.011,5,3)
    lathe(ln,[(.0,.05),(.05,.045),(.06,0)],f((0,.97,-.24)),(-.3,0,0),seg=14); pillow(mat('#fff2d8','knit',.95),.6,.5,.24,(.08,.80,-.02),(-.62,-.1,.16))
def seat_bath():
    w=mat('#ffffff',rough=.12,coat=.9); o=mat('#35b5a5',rough=.2,coat=.8); g=gold(); S=(1.28,1,.74)
    lathe(o,[(.0,.2),(.42,.2),(.62,.34),(.74,.62),(.78,.8)],seg=48,scl=S,sharp=0); ring(w,.79,.055,(0,.81,0),(HP,0,0),scl=(1.28,.76,1),u=52,v=10); lathe(w,[(.74,.8),(.7,.55),(.6,.4),(0,.36)],seg=44,scl=S,sharp=0)
    for a in (.75,-.75,math.pi-.75,math.pi+.75): x,z=math.sin(a)*.62,math.cos(a)*.40; ball(g,.09,(x,.07,z),(1,.75,1.2),u=12,v=8); tube(g,[(x,.1,z),(x*1.12,.2,z*1.12),(x*.95,.33,z*.95)],lambda t:.045-.01*t,7,4)
    # the water is cushions, the foam is cushions
    ball(mat('#7fcbe8','linen',.95),1,(0,.76,0),(.95,.17,.55),u=40,v=14,cut=0,vary=0); f=mat('#fdfdff','knit',1); r=random.Random(3); [ball(f,s,(x,y,z),u=16,v=11,vary=.04) for x,y,z,s in ((-.78,1.0,-.22,.24),(-.5,1.08,-.36,.27),(-.14,1.02,-.42,.24),(.18,1.08,-.4,.25),(-.92,.92,.04,.17),(.5,1.0,-.34,.2),(-.3,1.3,-.38,.16),(-.62,1.3,-.28,.13))]
    cyl(g,.075,.10,.05,(1.12,.025,0),seg=16); tube(g,[(1.12,.03,0),(1.13,.5,0),(1.16,.95,0),(1.08,1.3,0),(.9,1.34,0),(.8,1.2,0)],.045,11,6); # the tap stands on the floor beside the bath
    [ball(mat(c,rough=.3,coat=.5),.055,(1.14,1.02,s*.13),u=10,v=8) for s,c in ((1,'#ee5f52'),(-1,'#3f9fe6'))]; [rod(g,(1.14,1.02,0),(1.14,1.02,s*.1),.022,6) for s in (-1,1)]
    d=mat('#f7c531',rough=.35,coat=.5); x,y,z=.42,.98,.12; ball(d,.12,(x,y,z),(1.25,.85,1),u=16,v=11); ball(d,.082,(x+.07,y+.13,z+.03),u=14,v=10); ball(mat('#f08a2b',rough=.4),.035,(x+.15,y+.12,z+.05),(1.4,.5,1),u=9,v=7); [ball(mat('#23303c',rough=.3),.013,(x+.125,y+.155,z+.03+s*.045),u=8,v=6) for s in (-1,1)]
# ---- corners ----
def corner_plant(pot='#d9dde2',lf='#94b57c'): cyl(mat(pot,rough=.4,coat=.3),.2,.27,.42,(0,.21,0),seg=22); tuft(mat(lf,None,.6),(0,.62,0),.3,70,.42,.09,(1,.9,1),up=.7)
def corner_bollard():
    w=mat('#fbfaf4','wood',.5,coat=.2); rod(w,(0,0,0),(0,.95,0),.13,16); ball(w,.15,(0,.97,0),(1,.55,1)); lathe(mat('#2f7fc2',rough=.4),[(.132,.55),(.137,.57),(.137,.75),(.132,.77)],seg=20); rp=mat('#f0e0bd','thatch',.95); [ring(rp,.26-.02*(i%2),.045,(0,.045+.08*i,0),(HP,0,0),u=30,v=8) for i in range(4)]
def corner_alarm():
    """Koda: an alarm clock as tall as a wardrobe. It still doesn't wake him."""
    r=mat('#e8574d',rough=.28,coat=.8); st=mat('#dfe3e8',rough=.2,metal=.92); wh=mat('#fffaf0',rough=.5); bk=mat('#2a2f38',rough=.5); R=.74; y=1.02
    cyl(r,R,R,.5,(0,y,0),(HP,0,0),seg=56,bev=.08); ring(st,R-.06,.045,(0,y,.25),u=56,v=9); cyl(wh,R-.09,R-.09,.03,(0,y,.245),(HP,0,0),seg=52)
    [box(bk,.035 if i%3 else .055,.09 if i%3 else .13,.012,(math.sin(i*TAU/12)*.53,y+math.cos(i*TAU/12)*.53,.265),(0,0,-i*TAU/12),r=.004,vary=0) for i in range(12)]
    for a,l,w in ((-1.9,.3,.03),(.5,.45,.022)): rod(bk,(0,y,.275),(math.sin(a)*l,y+math.cos(a)*l,.275),w,8)
    ball(gold(),.05,(0,y,.28),(1,1,.5),u=14,v=9); # sleeping eyes and a yawn on its face
    [ring(bk,.085,.016,(s*.2,y+.15,.268),(0,0,math.pi),u=14,v=6,arc=math.pi) for s in (-1,1)]; ball(mat('#8f3b3b',None,.6),.07,(0,y-.23,.262),(1,1.15,.15),u=16,v=10); [ball(mat('#ffb3b3',None,.8),.07,(s*.36,y-.03,.262),(1,.7,.1),u=14,v=8) for s in (-1,1)]
    for s in (-1,1): ball(st,.3,(s*.42,y+.72,0),(1,.78,.9),(0,0,-s*.55),u=24,v=14,cut=0); rod(st,(s*.3,y+.6,0),(s*.4,y+.74,0),.035,8); rod(r,(s*.42,.42,0),(s*.6,.05,.05),.07,10); ball(r,.1,(s*.61,.06,.05),(1,.6,1),u=14,v=8); 
    ring(st,.2,.035,(0,y+.84,0),u=22,v=8,arc=math.pi); rod(st,(0,y+.72,0),(0,y+.92,0),.028,8); ball(st,.07,(0,y+.94,0),u=12,v=9)
    # his nightcap hangs on one bell
    c=mat('#5f8fc4','knit',.97); tube(c,[(.46,y+.93,.02),(.56,y+1.12,.02),(.78,y+1.1,.05),(.86,y+.86,.08)],lambda t:.2*(1-t)+.03,14,6); ring(mat('#fff2d8','knit',.97),.2,.05,(.45,y+.92,.02),(HP,.35,0),u=22,v=8); ball(mat('#fff2d8','knit',1),.08,(.87,y+.8,.08),u=14,v=10)
def corner_lighthouse(split=lambda:0,whole=lambda:0):
    """a lighthouse for the living room, on its rock; a paper boat has found it"""
    rk=mat('#8d9aa3',None,.9); r=random.Random(11); wh=mat('#fffaf0',rough=.42,coat=.35); rd=mat('#e5503f',rough=.38,coat=.45); br=gold(); dk=mat('#33414f',rough=.45,coat=.3)
    for k in range(9): a=k*TAU/9+.2; ball(rk,.17+.05*r.random(),(math.cos(a)*(.31+.03*r.random()),.05,math.sin(a)*(.31+.03*r.random())),(1.15,.75,1),(0,a,.2),u=9,v=6,cut=-.2)
    ball(rk,.40,(0,.02,0),(1,.42,1),u=20,v=10,cut=0)
    y0,y1=.14,1.36; R=lambda y:.275-.105*((y-y0)/(y1-y0))**.85; n=6
    for i in range(n): a=y0+(y1-y0)*i/n; b=y0+(y1-y0)*(i+1)/n; lathe((wh,rd)[i%2],[(R(a),a),(R((a+b)/2),(a+b)/2),(R(b),b)],seg=36,sharp=0)
    # the gallery, its rail, and the room of the lamp
    lathe(dk,[(.12,1.34),(.18,1.36),(.265,1.40),(.27,1.43),(.10,1.435)],seg=36); [rod(br,(math.sin(k*TAU/12)*.245,1.42,math.cos(k*TAU/12)*.245),(math.sin(k*TAU/12)*.245,1.55,math.cos(k*TAU/12)*.245),.008,6) for k in range(12)]; [ring(br,.245,.010,(0,y,0),(HP,0,0),u=40,v=6) for y in (1.55,1.49)]
    gl=mat('#ffb63d',glow=1.15); lathe(gl,[(.118,1.435),(.126,1.55),(.126,1.60),(.118,1.70)],seg=28,sharp=0); [rod(dk,(math.sin(k*TAU/6)*.142,1.43,math.cos(k*TAU/6)*.142),(math.sin(k*TAU/6)*.142,1.71,math.cos(k*TAU/6)*.142),.011,6) for k in range(6)]; ring(dk,.142,.013,(0,1.70,0),(HP,0,0),u=32,v=6)
    lathe(rd,[(.185,1.70),(.19,1.715),(.165,1.79),(.105,1.86),(.03,1.895),(0,1.9)],seg=32,sharp=0); lathe(rd,[(0,1.70),(.185,1.70)],seg=32); ball(br,.036,(0,1.92,0),u=14,v=9); rod(br,(0,1.92,0),(0,2.02,0),.008,6)
    # a door, a doormat, two small windows with somebody at home
    d=lambda y,w,h,m,z=.012: sheet(m,lambda u,v:((lambda a,q:(math.sin(a)*(R(q)+z),q,math.cos(a)*(R(q)+z)))((u-.5)*w/R(y),y+(v*(1 if abs(u-.5)<1e-9 else 1))*h*(1-.28*(2*u-1)**2*(v)))),10,8,uvs=(w,h),vary=0)
    d(.155,.20,.29,dk,.006); d(.16,.155,.25,mat('#2f8f9a',rough=.45,coat=.3),.014); ball(br,.012,(.045,.27,R(.27)+.022),u=8,v=6)
    for y,a in ((.72,.35),(1.06,-.3)): X=T((0,0,0),(0,a,0)); P=lambda u,v,z,w,h:(lambda q,t:(math.sin(t)*(R(q)+z),q,math.cos(t)*(R(q)+z)))(y+(v-.5)*h,(u-.5)*w/R(y)); sheet(dk,lambda u,v:P(u,v,.006,.105,.135),4,3,M=X,vary=0); sheet(gl,lambda u,v:P(u,v,.012,.075,.105),4,3,M=X,vary=0)
    # the boat: folded from blue paper, run aground on the rock, side on so that it reads as a boat
    pp=mat('#4fb3e8',None,.8); pi=mat('#e9f6ff',None,.85); M=T((.315,.168,.265),(.06,.12,.10),1.35); bm=bmesh.new(); V=[bm.verts.new(p) for p in ((-.19,.115,0),(.19,.115,0),(0,.07,.075),(0,.07,-.075),(-.10,0,0),(.10,0,0))]
    for f in ((0,2,4),(4,2,5),(5,2,1),(0,4,3),(4,5,3),(5,1,3)): bm.faces.new([V[i] for i in f])
    pour(bm,pp,M,smooth=False,vary=0); bm=bmesh.new(); V=[bm.verts.new(p) for p in ((-.085,.05,.012),(.085,.05,.012),(0,.215,.004),(-.085,.05,-.012),(.085,.05,-.012),(0,.215,-.004))]
    for f in ((0,1,2),(4,3,5),(0,2,5,3),(1,4,5,2),(0,3,4,1)): bm.faces.new([V[i] for i in f])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])   # paper has two sides here: no face may look inwards
    pour(bm,pi,M,smooth=False,vary=0)
# ---- on the table, on the shelf ----
def small_jar(): cyl(mat('#cfe5e0',None,.12),.12,.12,.28,(0,.14,0),seg=20,bev=.03); cyl(mat('#7fa66a',None,.6),.123,.123,.16,(0,.1,0),seg=20,bev=.02); cyl(mat('#c98a4f','wood',.6),.1,.1,.05,(0,.3,0),seg=16)
def small_tin():
    from rooms.dolphin import fish
    st=mat('#d5dae1',rough=.25,metal=.95); [ (lathe(st,[(0,0),(.15,0),(.155,.015)],(x,y,0),seg=24),lathe(mat(c,rough=.35,coat=.5),[(.152,.015),(.152,.2)],(x,y,0),seg=24),lathe(st,[(.155,.2),(.155,.22),(0,.215)],(x,y,0),seg=24),fish(mat('#fffaf0',None,.5),x,y+.11,.154,.6)) for x,y,c in ((-.17,0,'#ee5f52'),(.17,0,'#f7c531'),(0,.225,'#35b5a5'))]
def small_fruit():
    """a bowl with twelve fruits, each another one"""
    lathe(mat('#fff7e8',rough=.25,coat=.7),[(0,.0),(.12,0),(.13,.03),(.24,.09),(.31,.19),(.3,.2),(.22,.1),(0,.06)],seg=36); lathe(mat('#2f8f7f',rough=.3,coat=.6),[(.302,.165),(.314,.192)],seg=36)
    F=[('#e2342b',.075,1),('#f28c28',.078,1),('#f7c531',.07,1.25),('#8cc63a',.075,.95),('#3aa35a',.07,1.15),('#7d3fa0',.062,1.1),('#d8416a',.07,1),('#ffd9a0',.072,1.0),('#a83232',.06,1),('#f59bb0',.074,.98),('#4a6fd0',.055,1),('#c9d94a',.078,1.2)]; gs=mat('#6a4a2a',None,.8); lf=mat('#4f9a4a',None,.6)
    P=[(math.cos(a)*.19,.2,math.sin(a)*.19) for a in [i*TAU/7 for i in range(7)]]+[(math.cos(a)*.1,.29,math.sin(a)*.1) for a in [.4+i*TAU/4 for i in range(4)]]+[(0,.375,0)]
    for (c,r,h),p in zip(F,P): ball(mat(c,rough=.35,coat=.35),r*1.12,p,(1,h,1),(.2,0,.2),u=16,v=11,vary=0); rod(gs,(p[0],p[1]+r*1.05*h,p[2]),(p[0]+.01,p[1]+r*1.05*h+.05,p[2]),.007,5); leaf(lf,(p[0],p[1]+r*1.05*h+.02,p[2]),(.8,.4,.3),.08,.04)
def small_fish():
    """a goldfish with a snorkel"""
    gl=mat('#e8f6fb',rough=.02,clear=.96); lathe(gl,[(0,.01),(.15,.01),(.24,.09),(.27,.21),(.23,.33),(.17,.39),(.185,.41)],seg=36,sharp=0,vary=0); w=mat('#8fd4ee',rough=.03,clear=.9); lathe(w,[(0,.02),(.14,.02),(.225,.09),(.255,.21),(.235,.29),(0,.29)],seg=36,sharp=0,vary=0); ball(mat('#f3dba6','sand',.95),.19,(0,.03,0),(1,.2,1),u=18,v=8)
    o=mat('#ff8a2b',rough=.35,coat=.5); x,y=.01,.19; ball(o,.095,(x,y,0),(1.3,.95,.75),u=18,v=12); [ball(o,.07,(x-.16,y+s*.045,0),(1.1,.5,.25),(0,0,-s*.6),u=12,v=8) for s in (-1,1)]; ball(o,.05,(x-.02,y+.095,0),(1.3,.6,.2),u=10,v=7); [ (ball(mat('#ffffff',rough=.3),.03,(x+.075,y+.03,s*.05),u=12,v=9),ball(mat('#1d2430',rough=.2),.017,(x+.09,y+.03,s*.069),u=9,v=7)) for s in (-1,1)]
    k=mat('#23b5a8',rough=.4); tube(k,[(x+.12,y-.01,.05),(x+.15,y+.05,.075),(x+.09,y+.16,.075),(x+.09,y+.33,.075)],.013,8,5); rod(mat('#ff5a4a',rough=.4),(x+.09,y+.28,.075),(x+.09,y+.335,.075),.0165,8)
def small_books():
    cs=['#c8453b','#2f7fc2','#f0b429','#3f9a72','#7d5bb0','#e88a4f']; y=0; pg=mat('#fff6e2',None,.9)
    for i,(c,w,d,h) in enumerate(zip(cs,(.5,.46,.48,.42,.44,.36),(.36,.34,.33,.32,.3,.28),(.075,.06,.085,.055,.07,.06))):
        q=(.12,-.16,.22,-.1,.3,-.25)[i]; dx=(0,.02,-.03,.03,-.01,.02)[i]; M=T((dx,y+h/2,0),(0,q,0)); m=mat(c,'linen',.7); box_M(pg,(w-.03,h-.02,d-.03),M @ Matrix.Translation((.008,0,0)),r=.004); [box_M(m,(w,.012,d),M @ Matrix.Translation((0,s*(h/2-.006),0)),r=.004) for s in (-1,1)]; box_M(m,(.016,h,d),M @ Matrix.Translation((-w/2+.008,0,0)),r=.006); y+=h
    m=mat('#ffffff',rough=.2,coat=.7); lathe(m,[(0,.0),(.06,0),(.075,.02),(.08,.12),(.072,.12),(.066,.03),(0,.02)],(.02,y,0),seg=22); ring(m,.035,.011,(.105,y+.06,0),u=14,v=6); cyl(mat('#7a4a2b',rough=.3),.071,.071,.01,(.02,y+.1,0),seg=18)
def small_finder():
    """Finn: a fish finder that has found a pizza"""
    b=mat('#33536f',rough=.4,coat=.4); w=mat('#e6ecef',rough=.35,coat=.4); box(b,.62,.5,.3,(0,.29,0),r=.08,seg=3); ring(w,.19,.03,(-.06,.31,.155),u=34,v=9); cyl(mat('#0c3a2c',rough=.2,glow=.5),.185,.185,.015,(-.06,.31,.15),(HP,0,0),seg=34,vary=0); g=mat('#39c98a',glow=1); [ring(g,r,.004,(-.06,.31,.162),u=30,v=4,flat=.4,vary=0) for r in (.06,.12,.17)]
    z=.168; plate(mat('#ffe08a',glow=1.6),[(-.085,.06),(.085,.06),(0,-.115)],.004,(-.06,.32,z),(0,0,.25),vary=0); plate(mat('#d98b45',glow=1.1),[(-.1,.055),(.1,.055),(.095,.085),(-.095,.085)],.006,(-.06,.32,z+.001),(0,0,.25),vary=0); [cyl(mat('#ff5a4a',glow=1.6),.017,.017,.006,(-.06+x,.32+y,z+.003),(HP,0,0),seg=12,vary=0) for x,y in ((-.045,.03),(.025,.04),(-.01,-.03))]
    [ball(mat(c,glow=2),.02,(.21,.42-.09*i,.155),u=9,v=7) for i,c in enumerate(('#ff6a5c','#ffd54a','#6be58f'))]; rod(w,(.2,.52,0),(.32,.82,-.02),.012,7); ball(mat('#f7c531',rough=.3,coat=.5),.035,(.32,.83,-.02),u=12,v=8); [box(b,.08,.05,.2,(s*.22,.025,0),r=.015) for s in (-1,1)]
# ---- on a wall ----
def gilt(w,h,b=.13):
    g=gold(); 
    for s in (-1,1): box(g,w+b*2,b,.1,(0,s*(h+b)/2,.05),r=.035,seg=3); box(g,b,h+b*2,.1,(s*(w+b)/2,0,.05),r=.035,seg=3)
    [ball(g,.095,(sx*(w+b)/2,sy*(h+b)/2,.1),(1,1,.55),u=14,v=9) for sx in (-1,1) for sy in (-1,1)]; ball(g,.13,(0,(h+b)/2+.06,.08),(1.5,.8,.5),u=16,v=9)
def wall_portrait(av):
    gilt(.92,1.02); box(mat('#6b3f38','linen',.9),.96,1.06,.03,(0,0,.015),r=0); ball(mat('#8d5a4a','linen',.95),.44,(0,.0,.03),(1,1.08,.02),u=30,v=16); picture(av,.86,.86,(0,-.02,.052)); box(gold(),.3,.075,.02,(0,-.575,.108),r=.008)
def wall_rainbow():
    """a rainbow over a sea like glass"""
    w,h=1.35,.86; fm=mat('#ffffff','wood',.5,coat=.3); b=.08
    for s in (-1,1): box(fm,w+b*2,b,.07,(0,s*(h+b)/2,.035),r=.015); box(fm,b,h+.02,.064,(s*(w+b)/2,0,.032),r=.01)
    box(mat('#bfe4f5',None,.7),w,h,.02,(0,0,.01),r=0,vary=0); box(mat('#5fb6d9',rough=.15,coat=.8),w,.3,.02,(0,-.28,.014),r=0,vary=0); [box(mat('#a5dbec',rough=.2),l,.012,.004,(x,y,.027),r=0,vary=0) for x,y,l in ((-.3,-.2,.4),(.35,-.26,.3),(-.1,-.33,.5),(.3,-.38,.25))]
    for i,c in enumerate(('#ee5f52','#f59a3c','#f9d648','#5cc77c','#4a9fe0','#8b6fd0')): ring(mat(c,None,.7),.56-.045*i,.0235,(0,-.135,.028),u=36,v=5,arc=math.pi,flat=.3,vary=0)
    [ball(mat('#ffffff',None,.9),s,(x,-.12+y,.034),(1.3,.8,.15),u=16,v=9,vary=0) for x,y,s in ((-.56,0,.09),(-.44,.03,.1),(-.33,0,.07),(.36,0,.08),(.47,.035,.1),(.58,0,.075))]
def wall_biscuit():
    """a clock that is always right about snack time"""
    m=mat('#d99a52','sand',.85); bx,by,br=.36,.27,.17; O=[]
    for k in range(180):
        a=k*TAU/180; R=.42+.014*math.cos(a*22); x,y=math.cos(a)*R,math.sin(a)*R
        for (cx,cy,r) in ((bx,by,br),(bx-.16,by+.16,.11),(bx+.08,by-.17,.1)):
            d=math.hypot(x-cx,y-cy)
            if d<r: # pulled in to the edge of the bite, along the line to the middle
                ux,uy=math.cos(a),math.sin(a); t=ux*cx+uy*cy; q=max(0,r*r-(cx*cx+cy*cy-t*t)); x,y=ux*(t-math.sqrt(q)),uy*(t-math.sqrt(q))
        O.append((x,y))
    bm=bmesh.new(); F=[bm.verts.new((*p,.075)) for p in O]; E_=[bm.verts.new((p[0]*1.03,p[1]*1.03,.05)) for p in O]; B=[bm.verts.new((p[0]*1.03,p[1]*1.03,0)) for p in O]; c0=bm.verts.new((0,0,.082)); n=len(O)
    for i in range(n): j=(i+1)%n; bm.faces.new((F[i],F[j],c0)); bm.faces.new((E_[i],E_[j],F[j],F[i])); bm.faces.new((B[i],B[j],E_[j],E_[i]))
    pour(bm,m,vary=0); c=mat('#5a3420',rough=.5); r=random.Random(8)
    [ball(c,.032,(math.sin(k*TAU/12)*.33,math.cos(k*TAU/12)*.33,.076),(1,1,.55),(0,0,r.random()*3),u=10,v=7) for k in range(12) if k not in (1,2)]
    k=mat('#fffaf0',rough=.4,coat=.4); rod(k,(0,0,.1),(-.03,.25,.1),.016,7); rod(k,(0,0,.1),(-.16,-.07,.1),.02,7); ball(k,.034,(0,0,.102),(1,1,.6),u=12,v=8)
def wall_singer(split=lambda:0,whole=lambda:0):
    """a fish on a board that sings"""
    w=mat('#8a5c36','wood',.6,coat=.2); plate(w,[(math.cos(a)*.56,math.sin(a)*.34) for a in [k*TAU/28 for k in range(28)]],.06,(0,0,.03)); s=mat('#4a9fd8',rough=.3,coat=.6); b=mat('#dff1fa',rough=.35,coat=.5)
    split()
    ball(s,.2,(0,0,.14),(1.75,.85,.6),(0,0,.06),u=26,v=16); ball(b,.19,(.03,-.045,.155),(1.55,.62,.58),(0,0,.06),u=24,v=14); [ball(s,.14,(-.42,q*.09-.02,.13),(1.0,.45,.25),(0,0,-q*.7),u=14,v=9) for q in (-1,1)]; ball(s,.1,(-.02,.18,.13),(1.6,.7,.25),u=14,v=8)
    ball(mat('#ffffff',rough=.3),.052,(.2,.075,.235),(1,1,.6),u=14,v=10); ball(mat('#1d2430',rough=.2),.028,(.212,.075,.262),(1,1,.6),u=10,v=8); lathe(mat('#7a2f38',None,.6),[(.0,.0),(.055,.01),(.07,.03),(.08,.035)],(.335,-.0,.17),(0,.3,-HP),seg=16); ring(s,.07,.02,(.35,0,.17),(0,HP-.3,0),u=18,v=7)
    r=mat('#e8414f',None,.6); [ball(r,.055,(.13+q*.06,-.17,.24),(1,.75,.5),(0,0,q*.3),u=10,v=8) for q in (-1,1)]; ball(r,.026,(.13,-.17,.262),u=8,v=6)
    whole()
    n=mat('#f7c531',rough=.3,coat=.5)
    for x,y,k in ((.56,.2,1),(.74,.36,.85)): ball(n,.042*k,(x,y,.1),(1.25,.9,.6),(0,0,.4),u=12,v=8); rod(n,(x+.045*k,y,.1),(x+.045*k,y+.17*k,.1),.01,6); rod(n,(x+.045*k,y+.17*k,.1),(x+.12*k,y+.12*k,.1),.013,6)
# ---- from the ceiling ----
def hang_lantern(col): lantern((0,-.75,0),col,.75)
def hang_star():
    """a lamp like the morning star"""
    k=mat('#8a6a3a',rough=.5); rod(k,(0,0,0),(0,-.45,0),.012,6); g=mat('#ffe6a3',glow=3.2); y=-.88; bm=bmesh.new(); D=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
    import itertools
    for d in D: d=Vector(d); L=.42; q=d.to_track_quat('Y','Z').to_euler(); lathe(g,[(.11,.0),(.0,L)],(0,y,0),(q.x,q.y,q.z),seg=4,vary=0,sharp=0) if False else spike(g,Vector((0,y,0)),d,L,.105)
    ball(g,.122,(0,y,0),u=16,v=10,vary=0)      # a heart, or one looks into the hollow rays
    for s in itertools.product((-1,1),repeat=3): spike(mat('#ffd36b',glow=2.4),Vector((0,y,0)),Vector(s).normalized(),.27,.09)
def spike(m,p,d,L,r):
    u=d.cross(Vector((.3,.9,.2))).normalized(); v=d.cross(u); bm=bmesh.new(); a=[bm.verts.new(p+(u*math.cos(k*HP)+v*math.sin(k*HP))*r+d*r*.7) for k in range(4)]; t=bm.verts.new(p+d*L)
    for k in range(4): bm.faces.new((a[k],a[(k+1)%4],t))
    pour(bm,m,smooth=False,vary=.05)
def dove(m,p,t,s=1):
    M=Matrix.Translation(p) @ Matrix.Rotation(t,4,'Y') @ Matrix.Diagonal((s,s,s,1)); by=mat('#f0b429',None,.6)
    body=[(.30,.055),(.255,.10),(.19,.115),(.12,.085),(.02,.075),(-.10,.06),(-.22,.085),(-.36,.12),(-.33,.05),(-.36,.0),(-.24,.005),(-.12,-.045),(.02,-.075),(.13,-.05),(.21,.02),(.25,.045)]
    plate_M(m,body,.014,M,tone=1); plate_M(by,[(.30,.058),(.25,.072),(.25,.045)],.016,M,tone=1)
    wing=[(.10,0),(.09,.10),(.04,.23),(-.04,.33),(-.15,.39),(-.13,.30),(-.20,.30),(-.16,.21),(-.22,.19),(-.15,.10),(-.10,0)]
    for q in (-1,1): plate_M(m,wing,.008,M @ Matrix.Translation((.0,.045,q*.008)) @ Matrix.Rotation(q*.95,4,'X'),tone=1)
def hang_doves():
    w=mat('#ffffff',None,.8); k=mat('#c9a06c','wood',.6); s=mat('#9aa7b2',rough=.5); rod(s,(0,0,0),(0,-.22,0),.008,5)
    [rod(k,(-.5*math.cos(a),-.22,-.5*math.sin(a)),(.5*math.cos(a),-.22,.5*math.sin(a)),.016,7) for a in (.2,.2+HP)]
    for i,(a,q,l) in enumerate(((.2,1,.34),(.2,-1,.52),(.2+HP,1,.62),(.2+HP,-1,.24))):
        x,z=.48*q*math.cos(a),.48*q*math.sin(a); y=-.22-l; rod(s,(x,-.22,z),(x,y+.06,z),.004,4); dove(w,(x,y,z),-.5+i*.35,.78)
# ---- what every home has ----
def table(wood,top=None):
    w=mat(wood,'wood',.6); lathe(mat(top or wood,'wood',.55,coat=.2),[(0,.70),(.52,.70),(.545,.725),(.545,.755),(.52,.78),(0,.78)],seg=40,along=0); lathe(w,[(.3,0),(.31,.04),(.1,.1),(.075,.4),(.1,.68),(.2,.71)],seg=24)
def shelf(wood,w=.8):
    m=mat(wood,'wood',.6); box(m,w,.06,.34,(0,0,.17),r=.018,seg=2); [plate(m,[(0,0),(.26,0),(0,-.24)],.04,(s*w*.34,-.03,.0),(0,-HP,0)) for s in (-1,1)]
def bible(wood):
    """the open Bible on its stand: free, in every home"""
    w=mat(wood,'wood',.6,coat=.2); lathe(w,[(.26,0),(.27,.04),(.1,.09),(.055,.16),(.05,.95),(.08,1.0)],seg=24); M=T((0,1.12,0),(.62,0,0)); box_M(w,(.78,.03,.52),M,r=.012); box_M(w,(.78,.05,.03),M @ Matrix.Translation((0,.035,.25)),r=.01)
    cv=mat('#6b2f2a','leather',.7); box_M(cv,(.70,.014,.46),M @ Matrix.Translation((0,.024,-.01)),r=.005); pg=mat('#fffaf0',None,.9); ln=mat('#a9a192',None,.9); n=8
    for s in (-1,1):
        f=lambda u:(.032+.045*math.sin(min(1,u*1.35)*math.pi*.86)*(1-u*.25)); sheet(pg,lambda u,v,s=s:(s*u*.33,f(u),(v-.5)*.43*s),n,2,M=M,vary=0)
        for i in range(11):
            z=-.17+.034*i; L=1 if i%4!=3 else .6; sheet(ln,lambda u,v,s=s:(s*(.05+(u if s>0 else 1-u)*.0+u*.24*L) if s>0 else -(.05+.24)+u*.24*L,f((.05+u*.24*L)/.33 if s>0 else (.29-u*.24*L)/.33)+.0022,z+v*.009),6,1,M=M,vary=0)
    sheet(mat('#d23b3b',None,.6),lambda u,v:((u-.5)*.022+.02,.045+.012*(1-v)-(.12*max(0,v-.86)/.14),-.215+.50*min(1,v/.86)),1,12,M=M,vary=0)
def mat_door(col='#b98a52'): box(mat(col,'thatch',1),.95,.05,.6,(0,.025,0),r=.01)

LAND=[(142.5,-10.7),(143.5,-14.0),(145.3,-15.0),(146.0,-18.0),(148.0,-20.0),(149.5,-22.3),(150.8,-23.5),(153.0,-25.5),(153.5,-28.5),(152.8,-31.5),(151.3,-33.6),(150.2,-36.3),(149.9,-37.5),(147.8,-38.0),(146.4,-39.1),(145.0,-38.2),(143.5,-38.8),(141.0,-38.1),(139.7,-36.8),(138.6,-35.6),(138.1,-34.3),(137.6,-35.2),(136.9,-35.2),(137.5,-33.9),(137.7,-32.8),(136.0,-34.9),(135.2,-34.5),(134.2,-32.8),(131.2,-31.5),(128.9,-31.7),(126.0,-32.3),(123.7,-33.9),(120.0,-33.9),(118.0,-35.1),(115.2,-34.3),(115.7,-32.0),(114.6,-29.0),(113.4,-26.2),(113.7,-23.0),(114.2,-21.9),(116.8,-20.6),(119.0,-20.0),(121.2,-19.4),(122.2,-18.0),(122.9,-16.5),(124.5,-16.2),(125.8,-14.4),(127.5,-14.0),(128.3,-14.9),(129.6,-14.9),(130.2,-13.0),(131.0,-12.2),(132.7,-11.4),(135.2,-12.2),(136.8,-12.2),(136.0,-13.5),(135.5,-14.8),(137.5,-16.2),(139.3,-17.4),(140.8,-17.4),(141.6,-15.0),(141.6,-12.6)]
TAS=[(144.7,-40.7),(146.5,-41.1),(148.3,-40.9),(148.2,-42.2),(147.3,-43.4),(146.0,-43.4),(145.3,-42.3)]
def wall_australia():
    """Australia: red in the middle, green along the coast, a blue sea with a sail and a whale"""
    w,h=1.36,1.12; k=.0288; P=lambda L,s=1,c=(133.4,-25.6):[(((c[0]+(a-c[0])*s)-133.6)*.89*k,((c[1]+(b-c[1])*s)+26.6)*k) for a,b in L][::-1]
    fr=mat('#a87446','wood',.55,coat=.25); b=.085
    for s in (-1,1): box(fr,w+b*2,b,.1,(0,s*(h+b)/2,.05),r=.02,seg=2); box(fr,b,h+.02,.092,(s*(w+b)/2,0,.046),r=.012,seg=2)
    box(mat('#58b7dc',None,.6),w,h,.02,(0,0,.01),r=0,vary=0); wv=mat('#9adcf0',None,.6)
    for x,y in ((-.56,.40),(-.58,-.36),(-.2,-.44),(.52,-.44),(.58,.42),(.12,-.36)): [ring(wv,.032,.007,(x+(i-.5)*.064,y,.022),(0,0,0),u=8,v=4,arc=math.pi,flat=.4,vary=0) for i in range(2)]
    plate(mat('#fff1cf',None,.8),P(LAND,1.035),.02,(0,0,.026),vary=0); plate(mat('#fff1cf',None,.8),P(TAS,1.12,(146.5,-42.0)),.02,(0,0,.026),vary=0)
    plate(mat('#7dbb62',None,.85),P(LAND),.022,(0,0,.036),vary=0); plate(mat('#7dbb62',None,.85),P(TAS),.022,(0,0,.036),vary=0)
    B=lambda cx,cy,rx,ry,wv_:[(cx+math.cos(a)*rx*(1+wv_*math.sin(a*3+.6)),cy+math.sin(a)*ry*(1+wv_*math.cos(a*4))) for a in [i*TAU/40 for i in range(40)]]
    plate(mat('#f0b455',None,.9),B(-.10,.015,.375,.185,.05),.022,(0,0,.046),vary=0); plate(mat('#dd6f3c',None,.9),B(-.10,.012,.265,.125,.06),.022,(0,0,.056),vary=0)
    dn=mat('#b9512a',None,.9); [tube(dn,[(x+d*.055,y+.012*math.sin(d*2.2),.07) for d in (-1.5,-.5,.5,1.5)],.006,5,4,vary=0) for x,y in ((-.19,-.07),(-.03,-.09),(-.13,-.115))]
    # small things on it: gum trees, a sun, hills
    tr=mat('#f3e8d6',None,.8); lf=mat('#3f8f57',None,.8)
    for x,y,s in ((.42,-.10,1),(.33,-.30,.85),(.36,.12,.8),(-.44,-.2,.85)): rod(tr,(x,y-.03*s,.066),(x,y+.05*s,.066),.009*s,6); ball(lf,.045*s,(x,y+.075*s,.07),(1.15,.8,.5),u=12,v=8,vary=0)
    # a kangaroo, going somewhere
    kg=mat('#fff1cf',None,.8); K=[(-.17,-.055),(-.10,-.045),(-.055,-.005),(-.02,.03),(.02,.045),(.045,.075),(.05,.115),(.066,.082),(.095,.072),(.098,.058),(.07,.05),(.062,.02),(.085,-.005),(.075,-.012),(.045,.0),(.02,-.03),(.035,-.06),(.07,-.068),(.068,-.078),(.01,-.075),(-.012,-.04),(-.06,-.045),(-.10,-.062)]
    plate(kg,[(x*1.15,y*1.15) for x,y in K],.012,(-.10,.025,.072),sub=2,vary=0)
    # a sail in the west, a whale's tail in the south
    wh=mat('#ffffff',None,.7); plate(wh,[(0,0),(.075,0),(0,.13)],.012,(-.575,.03,.03),vary=0); plate(mat('#ee5f52',None,.7),[(-.045,.012),(-.008,.012),(-.008,.1)],.012,(-.575,.03,.03),vary=0); plate(mat('#8a5c36',None,.7),[(-.06,-.008),(.09,-.008),(.06,-.04),(-.035,-.04)],.014,(-.575,.03,.03),vary=0)
    dk=mat('#2f6d9e',None,.6); plate(dk,[(-.02,-.06),(.02,-.06),(.014,-.005),(.04,.012),(.085,.05),(.05,.052),(.0,.022),(-.05,.052),(-.085,.05),(-.04,.012),(-.014,-.005)],.014,(-.07,-.44,.032),sub=2,vary=0); [ring(wv,.03,.007,(-.07+x,-.50,.034),u=8,v=4,arc=math.pi,flat=.4,vary=0) for x in (-.06,0,.06)]
