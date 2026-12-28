"""The keepsakes: one small sculpture for the house from each of the fifteen places. Made like the things in things.py (kit.py), all on
the same turned stand (1 across the middle, .26 high) with the place's name on a plate. Measures: the stand's radius is 1; the site scales it.
Made at 0,0,0, foot on the floor, front to +z. No animals but white doves on the Mountain, no lampstand, no seven stars."""
import bpy, bmesh, math, random, os
from mathutils import Matrix, Vector, noise
import kit
from kit import *
FONT=os.environ.get('KEEP_FONT','Lexend-600.ttf'); TOP=.26
# ---- helps ----
_pour=kit.pour; BUMP=[0,1,0]
def pour2(bm,m,M=None,**k):
    if BUMP[0]:
        k.pop('uv',None)
        bm.normal_update(); a,f,s=BUMP; off=Vector((s*7.1,s*3.3,s*1.7)); D=[v.normal*(noise.noise((v.co*f+off))*a+noise.noise(v.co*f*2.3+off)*a*.45) for v in bm.verts]
        for v,d in zip(bm.verts,D): v.co+=d
    _pour(bm,m,M,**k)
kit.pour=pour2; pour=pour2
class rough:
    def __init__(s,a,f=2,seed=1): s.k=[a,f,seed]
    def __enter__(s): BUMP[:]=s.k
    def __exit__(s,*a): BUMP[:]=[0,1,0]
class at:
    """what is made inside stands at pos, turned and scaled"""
    def __init__(s,pos=(0,0,0),rot=(0,0,0),scl=1): s.m=T(pos,rot,scl)
    def __enter__(s): s.o=XF[0]; XF[0]=s.o @ s.m
    def __exit__(s,*a): XF[0]=s.o
def fade(stops,lo,hi,g=None,rough=.7,coat=0,glow=0):
    """a colour that changes with height: stops = [(0..1, colour)], lo and hi above the stand"""
    key=('fade',tuple(stops),lo,hi,g,rough,coat,glow)
    if key in MATS: return MATS[key]
    m=mat((.9+len(MATS)*1e-6,.9,.9),g,rough,0,0,coat); nt=m.node_tree; N,L=nt.nodes,nt.links; ge=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); mr=N.new('ShaderNodeMapRange'); cr=N.new('ShaderNodeValToRGB'); L.new(ge.outputs['Position'],sp.inputs[0]); L.new(sp.outputs[2],mr.inputs[0]); mr.inputs[1].default_value=lo+TOP; mr.inputs[2].default_value=hi+TOP; L.new(mr.outputs[0],cr.inputs[0])
    e=cr.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for i,(p,c) in enumerate(stops): e[i].position=p; e[i].color=(*lin(c),1)
    mul=[n for n in N if n.type=='MIX' and n.blend_type=='MULTIPLY'][0]; L.new(cr.outputs[0],mul.inputs[6])
    if glow: B=N['Principled BSDF']; L.new(cr.outputs[0],B.inputs['Emission Color']); B.inputs['Emission Strength'].default_value=glow
    MATS[key]=m; return m
def words(s,size,m,M=None,bend=0,depth=.012,mid=True):
    c=bpy.data.curves.new('w','FONT'); c.body=s; c.size=size; c.extrude=depth; c.resolution_u=3; c.align_x='CENTER'; c.align_y='CENTER' if mid else 'BOTTOM_BASELINE'; p=[f for f in bpy.data.fonts if f.filepath==FONT]; c.font=p[0] if p else bpy.data.fonts.load(FONT)
    o=bpy.data.objects.new('w',c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm=bmesh.new(); bm.from_mesh(me); wide=o.dimensions.x; bpy.data.objects.remove(o,do_unlink=True)
    if bend:
        for v in bm.verts: x,y,z=v.co; v.co=((bend+z)*math.sin(x/bend),y,(bend+z)*math.cos(x/bend))
    pour(bm,m,M,smooth=False,vary=0); return wide
def disc(m,r,y0,y1,seg=56,edge=.03,**k): lathe(m,[(r,y0),(r,y1-edge),(r-edge*.3,y1-edge*.3),(r-edge,y1),(0,y1)],seg=seg,along=0,**k)
def patch(m,x,z,a,b,y,h=.02,rot=0,n=26,wob_=.08,seed=1):
    """a flat blot on the ground: a pool, a shadow, a path's stone"""
    q=[1+wob_*noise.noise((math.cos(i/n*TAU)*1.7+seed*5,math.sin(i/n*TAU)*1.7,seed)) for i in range(n)]; plate(m,[(math.cos(i/n*TAU)*a*q[i],math.sin(i/n*TAU)*b*q[i]) for i in range(n)],h,(x,y,z),(-HP,rot,0))
def grass(n=70,r=.9,cols=('#6fae4c','#86bf57','#5b9a44'),keep=lambda x,z:True,h=.13,seed=4,w=.028):
    q=random.Random(seed); M=[mat(c,None,.8) for c in cols]
    for i in range(n):
        a=q.random()*TAU; d=r*math.sqrt(q.random()); x,z=math.cos(a)*d,math.sin(a)*d
        if not keep(x,z): continue
        for j in range(4): leaf(M[(i+j)%len(M)],(x+q.random()*.04,.05,z+q.random()*.04),(q.random()-.5,1.5,q.random()-.5),h*(.7+.7*q.random()),w,.25,q.random()*3)
def flower(x,z,c,s=1,y=.06):
    rod(mat('#5b9a44',None,.8),(x,y-.02,z),(x,y+.1*s,z),.012*s,5); p=mat(c,None,.6)
    for i in range(5): a=i/5*TAU; ball(p,.036*s,(x+math.cos(a)*.036*s,y+.12*s,z+math.sin(a)*.036*s),(1,.5,1),u=9,v=6,vary=0)
    ball(mat('#ffd76a',None,.6),.024*s,(x,y+.135*s,z),u=8,v=6,vary=0)
def stand(name):
    w=mat('#7a4a2c','wood',.5,coat=.35); lathe(w,[(1.06,0),(1.08,.02),(1.08,.06),(1.03,.085),(1.0,.1),(1.0,.2),(1.02,.215),(1.02,.245),(1.0,TOP),(0,TOP)],seg=72,along=0,vary=0)
    c=mat('#fff4dc',None,.45,coat=.3); ink=mat('#22304a',None,.6); size=.118; R=1.022; W=max(.62,min(1.5,len(name)*size*.60+.2))/2; H=.056
    sheet(c,lambda u,v:(R*math.sin((u-.5)*2*W/R),.15+(v-.5)*2*H,R*math.cos((u-.5)*2*W/R)),28,1,vary=0)
    for s in (-1,1): sheet(mat('#d9b98a',None,.5),lambda u,v:((R+.004)*math.sin((u-.5)*2*W/R),.15+s*(H-.004+v*.012),(R+.004)*math.cos((u-.5)*2*W/R)),28,1,vary=0)
    words(name,size,ink,T((0,.15,0)),bend=R+.003,depth=.004)
def onto(fn,name): 
    o=XF[0]; stand(name); XF[0]=o @ T((0,TOP,0)); fn(); XF[0]=o
# ---- 1 the village square: the bell one rings ----
def bell():
    st=mat('#d8cbb4','stone',.85); disc(st,.93,0,.05); q=random.Random(3)
    for r,n in ((.8,17),(.55,12),(.3,7)):
        for i in range(n): a=(i+.5*(r==.55))/n*TAU; box(mat(('#cbbca2','#e2d6c0','#bfb098')[i%3],'stone',.85),r*TAU/n-.03,.05,.21,(math.cos(a)*r,.05,math.sin(a)*r),(0,HP-a,0),r=.02,seg=2,vary=.1)
    w=mat('#a86c3e','wood',.65)
    for s in (-1,1): box(w,.15,1.42,.15,(s*.56,.78,0),r=.025,seg=2); box(mat('#cbbca2','stone',.85),.26,.13,.26,(s*.56,.11,0),r=.03,seg=2); rod_box(w,(s*.56,1.05,0),(s*.24,1.42,0),.09,.09)
    box(w,1.5,.14,.17,(0,1.49,0),r=.025,seg=2)
    rf=[mat(c,'wood',.7) for c in ('#3f78b5','#4a86c4','#376ba4')]; an=.62
    for s in (-1,1):
        for i in range(4):
            d=.10+.15*i
            for k in range(7): box(rf[(i+k)%3],.235,.035,.2,((k-3)*.236,1.99-d*math.sin(an)*1.0+.012*(3-i)*0,s*d*math.cos(an)),(s*(an-.09),0,0),r=.012)
    box(mat('#2f5f94','wood',.7),1.7,.07,.09,(0,2.02,0),r=.025,seg=2)
    for s in (-1,1): plate(w,[(-.42,1.62),(.42,1.62),(0,1.95)],.05,(s*.6,0,0),(0,HP,0)); 
    b=mat('#e0a044',None,.24,metal=.92); y=.72
    lathe(b,[p.to_tuple()[:2] for p in soft([(0,.60,0),(.10,.592,0),(.17,.55,0),(.205,.46,0),(.225,.34,0),(.255,.2,0),(.31,.08,0),(.365,.01,0),(.36,-.02,0),(.325,-.02,0),(.27,.08,0)],4)],(0,y,0),seg=48,vary=0,sharp=0)
    for h,r in ((.09,.312),(.40,.219)): ring(b,r,.012,(0,y+h,0),(HP,0,0),u=44,v=6,vary=0)
    cyl(w,.05,.05,.2,(0,1.38,0)); ball(mat('#8a5a2a',None,.35,metal=.8),.085,(0,y-.03,0)); 
    rp=mat('#f1e2c4','linen',.9); tube(rp,[(0,y-.1,0),(.01,.52,.03),(.0,.4,.06)],.018,6,4); rd=mat('#dc4b43',None,.8); ball(rd,.036,(0,.40,.06)); lathe(rd,[(.028,.39),(.036,.35),(.05,.27),(.062,.20),(0,.205)],(0,0,.06),seg=20); ring(mat('#ffd76a',None,.6),.036,.010,(0,.355,.06),(HP,0,0),u=16,v=5); [rod(mat('#b93a34',None,.9),(math.cos(a)*.037,.345,.06+math.sin(a)*.037),(math.cos(a)*.061,.205,.06+math.sin(a)*.061),.005,4) for a in [i/12*TAU for i in range(12)]]
    for i,(x,z,c) in enumerate([(-.8,.22,'#f28fb0'),(-.7,.36,'#fff3d6'),(-.62,.3,'#f7c04a'),(-.82,.06,'#f7c04a'),(.78,.25,'#fff3d6'),(.66,.37,'#f28fb0'),(.82,.1,'#e8665a')]): flower(x,z,c,1.25)
# ---- 2 harvest: the cart one fills ----
def apple(x,y,z,r,c,rot=0,leafy=True):
    m=mat(c,None,.35,coat=.4); lathe(m,[(0,-.80),(.35,-.84),(.72,-.6),(.97,-.1),(.98,.25),(.78,.62),(.45,.76),(.18,.72),(0,.56)],(x,y,z),(.35*math.sin(rot*3),rot,.35*math.cos(rot*2)),seg=18,scl=r,vary=.06,sharp=0)
    if leafy: rod(mat('#6b4526',None,.8),(x,y+r*.5,z),(x+.03,y+r*1.15,z),.011,5); leaf(mat('#5fa347',None,.6),(x+.01,y+r*.8,z),(math.cos(rot),.35,math.sin(rot)),r*1.0,r*.5,.3)
def cart():
    disc(mat('#8ec25a','grass',.95),.93,0,.05); grass(90,.88,keep=lambda x,z:abs(z)>.36 or abs(x)>.7,seed=8)
    w=mat('#b9793f','wood',.65); d=mat('#8f5a2e','wood',.7); 
    with at((-.08,.02,-.08),(0,-.28,0)):
        box(w,1.05,.05,.62,(0,.47,0),r=.012)
        for s in (-1,1):
            for k in range(2): box(w,1.13+.04*k,.125,.045,(0,.565+.145*k,s*(.325+.03*k)),(s*.2,0,0),r=.014,vary=.14); box(w,.045,.125,.66+.05*k,(s*(.535+.025*k),.565+.145*k,0),(0,0,-s*.18),r=.014,vary=.14)
            for x in (-.42,.42): box(d,.06,.36,.05,(x,.62,s*.385),(s*.2,0,0),r=.012)
            with at((.05,.36,s*.475)):
                ring(d,.30,.036,(0,0,0),u=36,v=8); ring(mat('#5b5f68',None,.4,metal=.6),.335,.014,(0,0,0),u=36,v=6,flat=2.4); cyl(d,.07,.07,.12,(0,0,0),(HP,0,0),seg=14); cyl(mat('#d9a441',None,.35,metal=.8),.035,.035,.14,(0,0,0),(HP,0,0),seg=12)
                for i in range(8): a=i/8*TAU; rod(w,(math.cos(a)*.05,math.sin(a)*.05,0),(math.cos(a)*.28,math.sin(a)*.28,0),.017,6)
            rod_box(d,(-.45,.47,s*.24),(-1.0,.66,s*.2),.05,.05); 
        rod(d,(.05,.36,-.5),(.05,.36,.5),.03,8); rod_box(d,(-.48,.45,.0),(-.56,.06,.0),.055,.055); rod(d,(-.93,.635,-.24),(-.93,.635,.24),.024,8)
        q=random.Random(5); C_=['#df3f35','#e5524a','#d43a3a','#9cc34a','#f0b53c','#e24a3e']
        for lay,(n,rx,rz,y) in enumerate([(5,.42,.2,.72),(4,.35,.18,.87),(3,.22,0,1.01)]):
            for j in range((3,2,1,1)[lay]):
                for i in range(n):
                    x=(i/(n-1)-.5)*2*rx if n>1 else 0; z=0 if lay>1 else (j-((3,2,1,1)[lay]-1)/2)*(.19); apple(x+q.random()*.03,y+q.random()*.02,z+q.random()*.03,.107,C_[q.randrange(6)],q.random()*6,lay>0)
    bk=mat('#8a5f3f','bark',.95); tube(bk,[(-.42,.0,-.58),(-.40,.5,-.60),(-.36,.95,-.56),(-.30,1.3,-.52)],lambda t:.10-.045*t,12,5); [tube(bk,[(-.37,.9,-.56),(-.37+dx*.6,1.15,-.55+dz*.6),(-.37+dx,1.4,-.55+dz)],.035,8,3) for dx,dz in ((.32,.08),(-.32,.06))]
    q2=random.Random(3); L_=[mat(c,None,.8) for c in ('#5da345','#6fb552','#4f9440','#7fc25c')]; top=[]
    for i in range(34): a=i*2.39996; y=1-2*(i+.5)/34; k=math.sqrt(1-y*y); p=(-.33+math.cos(a)*k*.40,1.55+y*.29,-.52+math.sin(a)*k*.26); ball(L_[i%4],.19*(.85+.3*q2.random()),p,u=14,v=10,vary=.04)
    for x,y,z in ((-.52,1.50,-.06),(-.18,1.36,-.07),(-.32,1.72,-.10),(-.66,1.70,-.16),(-.02,1.62,-.10),(-.68,1.36,-.20),(.12,1.42,-.22)): apple(x,y,z,.078,'#df3f35',x*7,False)
    sk=mat('#dcc193','linen',.95)
    with at((.60,.05,.36),(0,.4,0)):
        with rough(.03,5,3): lathe(sk,[(0,0),(.17,0),(.225,.06),(.235,.18),(.2,.31),(.11,.385),(.085,.405),(.13,.46),(.17,.50),(.12,.49),(0,.42)],seg=26,vary=0)
        ring(mat('#c9473f',None,.8),.092,.02,(0,.405,0),(HP,0,0),u=20,v=6)
        # the verse is on the sack: three lines of writing
        for i,l in enumerate((.17,.2,.13)): sheet(mat('#7b5230',None,.8),lambda u,v,i=i,l=l:((.246)*math.sin((u-.5)*l/.24),.235-.05*i+(v-.5)*.016,.246*math.cos((u-.5)*l/.24)),8,1,vary=0)
    apple(.16,.15,.68,.1,'#df3f35',1.0); apple(-.42,.15,.62,.095,'#9cc34a',2.4)
# ---- 3 the circuit: the kart waved in at the finish ----
def wheel_(x,y,z,r,w,rim='#f3f0ea'): 
    with at((x,y,z),(0,HP,0)): cyl(mat('#2b2c33',None,.8),r,r,w,(0,0,0),(HP,0,0),seg=22,bev=.03); cyl(mat(rim,None,.4),r*.55,r*.55,w+.012,(0,0,0),(HP,0,0),seg=16); cyl(mat('#e0463d',None,.4),r*.2,r*.2,w+.03,(0,0,0),(HP,0,0),seg=10)
def kart():
    rd=mat('#e2453b',None,.3,coat=.6); wh=mat('#fff6e6',None,.4,coat=.4); bk=mat('#2b2c33',None,.7); gy=mat('#8b93a1',None,.35,metal=.7)
    box_M2(bk,(.40,.05,.84),T((0,.10,0)),r=.02); box_M2(rd,(.30,.13,.34),T((0,.17,.34),(.16,0,0)),r=.06); box_M2(rd,(.50,.07,.15),T((0,.11,.53)),r=.034); [box_M2(rd,(.12,.12,.40),T((s*.25,.15,.0)),r=.05) for s in (-1,1)]; None
    box_M2(bk,(.25,.07,.25),T((0,.16,-.13)),r=.03); box_M2(bk,(.25,.30,.075),T((0,.29,-.27),(-.2,0,0)),r=.035); box_M2(gy,(.32,.15,.14),T((0,.18,-.40)),r=.03); [cyl(gy,.025,.03,.18,(s*.1,.25,-.47),(-1.2,0,0),seg=10) for s in (-1,1)]
    ring(bk,.085,.016,(0,.33,.09),(-.9,0,0),u=20,v=7); rod(gy,(0,.33,.09),(0,.2,.2),.014,6); cyl(wh,.10,.10,.02,(0,.236,.36),(.16,0,0),seg=26); words('13',.115,mat('#22304a',None,.6),T((0,.249,.362),(-HP+.16,0,0)),depth=.004)
    for s in (-1,1): wheel_(s*.29,.115,.36,.115,.11); wheel_(s*.30,.135,-.32,.135,.15)
    rod(gy,(-.28,.115,.36),(.28,.115,.36),.02,6); rod(gy,(-.28,.135,-.32),(.28,.135,-.32),.02,6)
def circuit():
    disc(mat('#7fbf55','grass',.95),.93,0,.05); grass(60,.88,keep=lambda x,z:abs(x)>.62,seed=2,h=.1); tr=mat('#5c5f6a','stone',.9)
    half=lambda x:math.sqrt(max(0,.925**2-x*x)); XS=[-.5+i/16 for i in range(17)]; plate(tr,[(x,-half(x)) for x in XS]+[(x,half(x)) for x in XS[::-1]],.03,(0,.053,0),(-HP,0,0))
    K=[mat('#22242b',None,.6),mat('#fff9ee',None,.6)]
    for s in (-1,1):
        for i in range(10): z=-.72+.16*i; box(mat(('#e2453b','#fff6e6')[i%2],None,.6),.07,.045,.155,(s*.535,.07,z),r=.012)
    for i in range(10):
        for j in range(3): box(K[(i+j)%2],.099,.008,.099,(-.45+.1*i,.071,-.28+.1*j),r=0,vary=0)
    for s in (-1,1):
        for i in range(8): cyl(mat(('#e2453b','#fff6e6')[i%2],None,.45,coat=.3),.055,.055,.165,(s*.70,.13+.165*i,-.18),seg=18,bev=.004,vary=0)
        box(mat('#4a4d57','stone',.8),.24,.1,.24,(s*.70,.09,-.18),r=.025,seg=2); ball(mat('#ffcf4a',None,.35,coat=.4),.085,(s*.70,1.82,-.18))
    box_M2(mat('#2f6fd0',None,.4,coat=.3),(1.42,.42,.09),T((0,1.52,-.18)),r=.03)
    for i in range(14):
        for j in range(2): box(K[(i+j)%2],.093,.075,.012,(-.605+.0931*i,1.36+.075*j,-.13),r=0,vary=0); box(K[(i+j+1)%2],.093,.06,.012,(-.605+.0931*i,1.70-.0+(.0 if j else -.06),-.13),r=0,vary=0) if False else None
    words('FINISH',.215,mat('#fff9ee',None,.5),T((0,1.60,-.13)),depth=.012)
    with at((.06,.068,.36),(0,.5,0),1.02): kart()
    for k in range(3): ring(mat(('#2b2c33','#e2453b','#2b2c33')[k],None,.8),.085,.045,(-.76,.1+.08*k,.28),(HP,0,0),u=20,v=8); ring(mat(('#fff6e6','#2b2c33','#fff6e6')[k],None,.8),.085,.045,(.78,.1+.08*k,.22),(HP,0,0),u=20,v=8)
# ---- 4 the beach road: the wave that brought a letter ----
def wave():
    disc(mat('#f0d9a4','sand',.95),.93,0,.05); N1=[mat('#f7fdff',None,.7)]
    # looked at along the beach: the wave rises on the left, curls over to the right and runs out on the sand
    P=[(-.90,.02),(-.84,.16),(-.72,.42),(-.56,.78),(-.32,1.16),(.02,1.42),(.38,1.46),(.68,1.28),(.82,.98),(.78,.76),(.70,.78),(.70,.94),(.58,1.10),(.36,1.14),(.14,1.02),(.00,.78),(-.02,.52),(.08,.31),(.28,.17),(.55,.09),(.80,.05)]
    Q=soft([(x,y,0) for x,y in P],5); n=len(Q); nz=40; W=.44
    m=fade([(0,'#1b7fb4'),(.3,'#2b9fca'),(.6,'#4fc3d9'),(.82,'#93e0e2'),(1,'#dff7f4')],0,1.5,None,.12,coat=.7)
    def pt(p,t):
        h=(1-max(0,-t)**2.2*.78)*(1-max(0,t)**5*.12); return (p.x*.90*(1-.16*max(0,-t)**2)*(1-.06*max(0,t)**3),.03+p.y*h,t*W-.04+.10*(p.y/1.4)*(1 if t<0 else .3))
    bm=bmesh.new(); R=[]
    for i in range(nz+1): t=-1+2*i/nz; R.append([bm.verts.new(pt(p,t)) for p in Q])
    for A,B in zip(R,R[1:]):
        for j in range(n-1): bm.faces.new((A[j],B[j],B[j+1],A[j+1]))
    pour(bm,m,vary=0)
    # its two ends are closed, the near one like a cut through the water, in bands from deep to light
    from mathutils.geometry import tessellate_polygon
    for t in (-1,1):
        O=[Vector(pt(p,t)) for p in Q]; bm=bmesh.new(); V=[bm.verts.new(o) for o in O]
        for a,b,c in tessellate_polygon([[Vector((o.x,o.y,0)) for o in O]]):
            try: f=bm.faces.new((V[a],V[b],V[c]))
            except ValueError: continue
            f.normal_update()
            if f.normal.z*t<0: f.normal_flip()
        pour(bm,m,smooth=False,vary=0)
    fo=mat('#ffffff',None,.8); li=mat('#c9f3f2',None,.4); q=random.Random(6); near=lambda x,y:min(range(n),key=lambda j:(Q[j].x-x)**2+(Q[j].y-y)**2); lip=near(.76,.76)
    # light lines that follow the curl on the near end, and up its hollow
    for o,w,e in ((.075,.015,1.30),(.150,.011,1.34)):
        L=[]
        for j in range(3,near(.62,e)):
            a,b=Q[j-1],Q[j+1]; d=(b-a).normalized(); L.append(Vector(pt(Q[j]+Vector((d.y,-d.x,0))*o,1))+Vector((0,0,.004)))
        tube(li,L[::4],lambda t,w=w:w*(.3+math.sin(t*math.pi)),6,3,flat=.4,vary=0)
    for zt in (-.62,-.30,.02,.34,.66): tube(li,[Vector(pt(Q[j],zt+.03*math.sin(j*.4)))+Vector((.006,.004,0)) for j in range(near(.58,1.10),n-6,3)],.010,5,2,vary=0)
    for i in range(34):
        t=-1+2*i/33
        for j,r in ((lip,.070),(lip-3,.068),(lip-6,.062),(lip-9,.054),(lip-12,.044),(lip+3,.050)): x,y,z=pt(Q[max(0,j)],t); ball(fo,r*(.75+.55*q.random())*(.55+.45*(1+t)/2),(x+.02*q.random(),y,z),u=10,v=7,vary=0)
    for i in range(9): ball(fo,.018+.016*q.random(),(.86+.10*q.random()-.05,.60+.5*q.random(),-.1+.6*q.random()),u=8,v=6,vary=0) if False else None
    for i in range(30): z=-.62+1.24*i/29; x=min(.74+.03*math.sin(i*1.3),math.sqrt(max(.01,.90**2-z*z))-.02); ball(fo,.040+.028*q.random(),(x,.07,z),(1,.6,1),u=9,v=6,vary=0)
    # the letter it brought: rolled up, a red ribbon round it, just come ashore
    pa=mat('#fff1cf','linen',.8); rb=mat('#dc4b43',None,.6)
    with at((.34,.180,.62),(0,.35,.03),1.0):
        with at((0,0,0),(0,HP,0)):
            cyl(pa,.115,.115,.58,(0,0,0),(HP,0,0),seg=30,bev=.004,cap=False)
            for s in (-1,1): sp=[(math.cos(a)*(.02+.095*a/14),math.sin(a)*(.02+.095*a/14),s*.29) for a in [k*.5 for k in range(29)]]; tube(mat('#d9b77c',None,.8),sp,.007,5,1); cyl(mat('#f5e2b6',None,.9),.108,.108,.004,(0,0,s*.282),(HP,0,0),seg=22,bev=0)
            ring(rb,.119,.016,(0,0,0),u=30,v=6,flat=2.6)
        for s in (-1,1):
            tube(rb,[(0,.125,.0),(s*.05,.185,.02),(s*.13,.185,.03),(s*.12,.125,.03),(0,.125,.0)],.017,6,5,flat=.5); tube(rb,[(0,.125,.02),(s*.06,.10,.07),(s*.09,.03,.125)],.015,5,4,flat=.45)
        ball(rb,.030,(0,.135,.01))
    st=mat('#ef7f58','stone',.8); S=[]
    for k in range(10): a=k/10*TAU+.3; r=.13 if k%2==0 else .058; S.append((math.cos(a)*r,math.sin(a)*r))
    with at((-.34,.085,.68),(-HP+.10,.0,0)): plate(st,S,.045,sub=3); [ball(mat('#ffd2b0',None,.8),.012,(math.cos(k/5*TAU+.3)*.06,math.sin(k/5*TAU+.3)*.06,.024),u=7,v=5) for k in range(5)]
    for x,z,c in ((-.58,.60,'#f6c9c0'),(-.08,.80,'#fff3e2')): lathe(mat(c,None,.4,coat=.3),[(0,0),(.05,.01),(.065,.03),(.03,.06),(0,.07)],(x,.05,z),(.3,0,.2),seg=14)
# ---- 5 the outback: the waterhole one tracked down ----
def outback():
    disc(mat('#d9713c','red',.95),.93,0,.05); L=[]; k=0; q=random.Random(5); cs=['#a83f24','#cf5f33','#b94a2b','#e07b45','#c4532e','#d96c3c','#b34a2a','#ec945a','#d4683a','#f0a368']
    for i,c in enumerate(cs): a=i/len(cs); L+=[(a+.012 if i else 0,c),(a+.085,c)]
    m=fade(L[:20],0,1.72,'stone',.95)
    with rough(.085,2.4,4):
        tube(m,[(-.52,-.05,-.24),(-.60,.35,-.26),(-.60,.80,-.25),(-.40,1.25,-.23),(-.02,1.46,-.22),(.36,1.30,-.23),(.54,.85,-.25),(.55,.40,-.26),(.50,-.05,-.24)],lambda t:.285-.10*math.sin(t*math.pi)**1.5+.035*math.sin(t*23),36,14,vary=0)
    with rough(.08,3.2,9):
        for x,y,z,r,s in ((-.78,.12,.06,.17,(1,.85,1)),(.76,.10,.02,.17,(1,.8,1.1)),(-.36,.08,-.60,.22,(1.2,.8,.8)),(.30,.08,-.62,.22,(1.3,.7,.7)),(.86,.05,.24,.075,(1,.8,1)),(-.80,.05,.30,.07,(1,.8,1))): ball(m,r,(x,y,z),s,u=26,v=18,vary=.05)
    X,Z=-.10,.22; patch(mat('#a84a2a','red',.95),X,Z,.50,.36,.055,.02,n=40,seed=2); patch(mat('#8f7a4a',None,.9),X,Z,.45,.315,.062,.02,n=40,seed=2); patch(mat('#2f9fc4',None,.05,coat=1),X,Z,.41,.28,.070,.02,n=40,seed=2)
    for r in (.17,.27): ring(mat('#8fdcec',None,.15,coat=.6),r,.006,(X+.02,.083,Z-.01),(HP,0,0),(1,.68,1),u=44,v=5,vary=0)
    G_=[mat(c,None,.8) for c in ('#8fae52','#c9b65e','#a9a24e')]
    for x,z,n,h in ((-.60,.32,16,.30),(.33,.02,14,.30),(.80,-.32,14,.26),(-.88,-.22,12,.24),(-.42,-.04,9,.2)):
        for i in range(n): a=q.random()*TAU; leaf(G_[i%3],(x,.05,z),(math.cos(a)*.55,1.1,math.sin(a)*.55),h*(.7+.5*q.random()),.026,.25,q.random()*3)
    # the tracks that led there: hop by hop, two long feet each time, from the rim to the water
    dk=mat('#8a3820',None,.95)
    for t in (0,.33,.66,1):
        x,z=.74-.42*t,.46+.02*math.sin(t*3)-.07*t; d=Vector((-1,0,-.15)).normalized(); s_=Vector((.15,0,-1)).normalized()
        for sg in (-1,1): c=Vector((x,0,z))+s_*sg*.042; patch(dk,c.x,c.z,.062,.021,.056,.010,rot=-.15,n=14,wob_=0)
# ---- 6 the camp: the fire everybody sits round ----
def flame(x,y,z,r,h,stops,tw=0,glow=3,seed=1):
    m=fade(stops,y,y+h,None,.9,glow=glow); n=18; bm=bmesh.new(); u=18; R=[]
    for i in range(n+1):
        t=i/n; rr=r*(math.sin(math.pi*min(1,(t*.92+.16))**.72)**.9 if t<1 else 0)*(1-t)**.25; ox=tw*math.sin(t*3.2+seed)*t*r*.8; oz=tw*math.cos(t*2.6+seed)*t*r*.4; R.append([bm.verts.new((x+ox+math.cos(a)*rr,y+h*t,z+oz+math.sin(a)*rr)) for a in [TAU*j/u for j in range(u)]] if 0<i<n else [bm.verts.new((x+ox,y+h*t,z+oz))])
    for A,B in zip(R,R[1:]):
        for j in range(u):
            k=(j+1)%u; bm.faces.new((A[0],B[j],B[k]) if len(A)==1 else (A[j],B[0],A[k]) if len(B)==1 else (A[j],B[j],B[k],A[k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,m,vary=0)
def camp():
    disc(mat('#5f8f4c','grass',.95),.93,0,.05); patch(mat('#6a5140','soil',.95),0,0,.52,.52,.055,.02,seed=4); grass(70,.9,('#5b9148','#6fa653','#4b7f40'),keep=lambda x,z:math.hypot(x,z)>.62,seed=9)
    with rough(.05,4,3):
        for i in range(11): a=i/11*TAU; ball(mat(('#9a948c','#b3aca2','#857f78')[i%3],'stone',.9),.115,(math.cos(a)*.47,.09,math.sin(a)*.47),(1.1,.8,1),(0,-a,0),u=14,v=10)
    bk=mat('#7a4c2c','bark',.95); en=mat('#e4b77c','wood',.8)
    for i in range(5):
        a=i/5*TAU+.3; p=Vector((math.cos(a)*.36,.10,math.sin(a)*.36)); t=Vector((-math.cos(a)*.04,.40,-math.sin(a)*.04)); rod(bk,p,t,.062,10); d=(p-t).normalized(); rod(en,p,p+d*.006,.054,10)
    F=[(0,'#ffd84a'),(.35,'#ffa52e'),(.75,'#f4682a'),(1,'#e0432a')]; I=[(0,'#fff6c8'),(.5,'#ffe06a'),(1,'#ffb93a')]
    flame(0,.16,0,.20,.62,F,.6,1.6); [flame(math.cos(a)*.15,.15,math.sin(a)*.15,.11,h,F,.5,1.6,a) for a,h in ((.7,.40),(2.4,.45),(3.9,.36),(5.3,.42))]; flame(0,.15,.09,.11,.40,I,.4,2.6,2)
    pl=mat('#8c5a34','wood',.8); ap=Vector((0,1.62,0))
    for i in range(3): a=i/3*TAU-HP; f=Vector((math.cos(a)*.74,.04,math.sin(a)*.74)); d=(ap-f).normalized(); rod(pl,f,ap+d*.24,.034,9)
    for k in range(4): ring(mat('#d9c39a','linen',.9),.07,.016,(0,1.57+.028*k,0),(HP+.1*(k%2),0,.1),u=18,v=6)
    ir=mat('#3a3d45',None,.4,metal=.7); [ring(ir,.026,.007,(0,1.50-.042*k,0),(0,HP*(k%2),0),(.7,1,1),u=12,v=5) for k in range(8)]
    en=mat('#2f73b8',None,.25,coat=.8); y=.93
    with at((0,y,0),(0,-2.15,0)):
        lathe(en,[(0,-.17),(.17,-.17),(.215,-.13),(.225,-.03),(.20,.07),(.14,.125),(.12,.135)],(0,0,0),seg=34,vary=0); lathe(en,[(.128,.13),(.10,.165),(.03,.185),(0,.185)],(0,0,0),seg=30,vary=0); ball(mat('#f7ecd6',None,.4,coat=.5),.030,(0,.205,0)); ring(mat('#f7ecd6',None,.35,coat=.5),.131,.010,(0,.133,0),(HP,0,0),u=30,v=6)
        tube(en,[(.17,-.07,0),(.27,-.02,0),(.31,+.07,0),(.36,+.10,0)],lambda t:.045-.018*t,10,5); tube(ir,[(-.19,+.06,0),(-.17,+.22,0),(0,+.29,0),(.17,+.22,0),(.19,+.06,0)],.013,7,6)
    q=random.Random(4); 
    for i in range(9): a=q.random()*TAU; r=.16+.22*q.random(); ball(mat('#ffc14d',None,.9,glow=4),.013+.008*q.random(),(math.cos(a)*r,.62+.85*q.random(),math.sin(a)*r),u=7,v=5)
    with at((.62,.05,.50),(0,.75,0)): cyl(bk,.10,.10,.42,(0,.09,0),(0,0,HP),seg=16); [cyl(mat('#e4b77c','wood',.8),.088,.088,.008,(s*.212,.09,0),(0,0,HP),seg=16) for s in (-1,1)]
# ---- 7 the bridge: a ship's flags, and they say ONE ----
def flag(x,y,z,w,h,col,nu=12,nv=8,ph=0):
    """col(u, v) with u from the mast, v from the top; a cell on the slope of a slanted flag is cut from corner to corner"""
    f=lambda u,v:(x+u*w,y-v*h-.03*u*u*h,z+.035*math.sin(u*4.6+ph)*(.25+u)); by={}
    for i in range(nu):
        for j in range(nv):
            a,b,c,d=(i/nu,j/nv),((i+1)/nu,j/nv),((i+1)/nu,(j+1)/nv),(i/nu,(j+1)/nv)
            for tri in ((a,b,c),(a,c,d)): u=sum(p[0] for p in tri)/3; v=sum(p[1] for p in tri)/3; by.setdefault(col(u,v),[]).append(tri)
    for c,L in by.items():
        bm=bmesh.new(); V={}; g=lambda p:V.setdefault(p,None) or V.__setitem__(p,bm.verts.new(f(*p))) or V[p]
        for t in L: bm.faces.new([g(p) for p in t][::-1])
        pour(bm,mat(c,'linen',.85),vary=0)
def bridge():
    disc(mat('#2f86b5',None,.18,coat=.6),.93,0,.05); q=random.Random(3)
    for i in range(16): a=q.random()*TAU; r=.5+.38*q.random(); x,z=math.cos(a)*r,math.sin(a)*r; tube(mat('#a9dcec',None,.4),[(x-.07,.054,z),(x-.02,.062,z+.012),(x+.03,.062,z-.004),(x+.08,.054,z+.01)],.008,5,3)
    st=mat('#e3d5b8','stone',.85); ir=mat('#5f7280',None,.45,metal=.35); dk=mat('#4d5e6b',None,.5,metal=.3)
    for s in (-1,1):
        box(st,.30,.38,.62,(s*.70,.20,0),r=.02)
        for zz in (-1,1): box(st,.21,.62,.17,(s*.70,.66,zz*.20),r=.02); box(st,.25,.06,.21,(s*.70,.98,zz*.20),r=.015); box(st,.15,.09,.12,(s*.70,1.05,zz*.20),r=.015); box(st,.25,.05,.21,(s*.70,.62,zz*.20),r=.012)
    box(mat('#6d6f78','stone',.8),1.74,.05,.30,(0,.47,0),r=.01); [box(ir,1.72,.05,.03,(0,.49,s*.165),r=.008) for s in (-1,1)]
    N=12; up=lambda x:.66+.54*(1-(x/.60)**2); lo=lambda x:.20+.80*(1-(x/.62)**2)
    for s in (-1,1):
        z=s*.165; X=[-.59+1.18*i/N for i in range(N+1)]; tube(ir,[(x,up(x),z) for x in X],.026,7,2); tube(ir,[(x,lo(x),z) for x in X],.030,7,2)
        for i,x in enumerate(X):
            rod(dk,(x,lo(x),z),(x,up(x),z),.011,5)
            if i<N: a,b=(x,X[i+1]); rod(dk,(a,lo(a),z),(b,up(b),z),.009,5) if x<-.01 else rod(dk,(a,up(a),z),(b,lo(b),z),.009,5)
            if lo(x)>.52: rod(dk,(x,.49,z),(x,lo(x),z),.009,5)
    for i in range(1,N): x=-.59+1.18*i/N; rod(dk,(x,up(x),-.165),(x,up(x),.165),.012,5)
    wm=mat('#fff7e8',None,.45); y0=up(0); rod(wm,(0,y0-.02,0),(0,2.20,0),.026,10); ball(mat('#f2b53c',None,.3,metal=.6),.045,(0,2.21,0)); rod(mat('#c9b48a',None,.9),(.04,y0+.04,0),(.028,2.16,0),.006,5)
    w,h=.46,.27; Y,Rd,B,W_='#f7c933','#e23b35','#2457a8','#fffdf4'
    flag(.035,2.13,0,w,h,lambda u,v:Rd if u>v else Y,12,12,0); flag(.035,1.82,0,w,h,lambda u,v:B if (int(u*4)+int(v*4))%2==0 else W_,12,8,.7); flag(.035,1.51,0,w,h,lambda u,v:B if v<.5 else Rd,12,8,1.4)
# ---- 8 the night city: the tiles that play ----
def city():
    disc(mat('#2a2645',None,.25,coat=.7),.93,0,.05); C_=[('#ff5fa8',.50),('#4fd6ff',.32),('#ffc845',.62),('#8c6bff',.28),('#56e39f',.44),('#ff7a59',.24),('#4fa8ff',.18),('#ff8fd0',.30),('#ffe07a',.14)]
    with at((0,0,.10),(0,HP/2,0)):
        for i in range(3):
            for j in range(3): c,h=C_[i*3+j]; x,z=(j-1)*.40,(i-1)*.40; box_M2(mat('#3a3560',None,.4,coat=.3),(.37,h,.37),T((x,.05+h/2,z)),r=.025); box_M2(mat(c,None,.35,glow=.9),(.31,.03,.31),T((x,.055+h,z)),r=.014); [box(mat(c,None,.4,glow=.7),.25,.018,.012,(x,.05+h-.07-.07*k,z+.186),r=0) or box(mat(c,None,.4,glow=.7),.012,.018,.25,(x+.186,.05+h-.07-.07*k,z),r=0) for k in range(max(1,int((h-.05)/.11)))]
    pk=mat('#ff6fb5',None,.3,glow=2.6); cy=mat('#66e0ff',None,.3,glow=2.4); fr=mat('#1d1a33',None,.5)
    with at((0,.02,-.46)):
        for s in (-1,1): rod(fr,(s*.36,.02,0),(s*.36,1.0,0),.026,8)
        plate(fr,[(-.62,.95),(.62,.95),(.62,2.12),(-.62,2.12)],.05,(0,0,-.03)); 
        P=[(-.56,1.01),(.56,1.01),(.56,2.06),(-.56,2.06)]; tube(cy,[(x,y,.03) for x,y in [(-.5,1.01),(.5,1.01),(.56,1.07),(.56,2.0),(.5,2.06),(-.5,2.06),(-.56,2.0),(-.56,1.07)]],.018,7,1,True)
        for x,y in ((-.24,1.27),(.22,1.36)): ring(pk,.098,.024,(x,y,.045),(0,0,.35),(1.25,.9,1),u=26,v=7)
        tube(pk,[(-.135,1.29,.045),(-.135,1.80,.045),(.325,1.90,.045),(.325,1.38,.045)],.024,7,1); tube(pk,[(-.135,1.68,.045),(.325,1.78,.045)],.024,7,1)
# ---- 9 the detective's room: the gramophone ----
def gramophone():
    disc(mat('#8f5f3a','wood',.6,coat=.2),.93,0,.05); lathe(mat('#8c2f39','knit',.95),[(.80,.05),(.79,.07),(.68,.072),(0,.072)],seg=48,along=0); [ring(mat(c,'knit',.95),r,.012,(0,.072,0),(HP,0,0),u=60,v=6) for r,c in ((.73,'#f0d49a'),(.62,'#2f4f5f'))]
    wd=mat('#9a5a30','wood',.4,coat=.5); dk=mat('#6f3d20','wood',.45,coat=.4); br=mat('#e2ae55',None,.25,metal=.9); bk=mat('#1f2026',None,.25,coat=.6)
    with at((-.08,.07,.12),(0,.32,0)):
        box(dk,1.0,.07,.84,(0,.045,0),r=.03,seg=3); box(wd,.90,.27,.74,(0,.20,0),r=.025,seg=2); box(dk,.98,.055,.82,(0,.355,0),r=.022,seg=3); 
        for x in (-.33,0,.33): box(dk,.27,.17,.012,(x,.20,.371),r=.01)
        [ball(br,.022,(x,.20,.385)) for x in (-.33,0,.33)]; [ball(br,.045,(sx*.42,.02,sz*.34),(1,.8,1)) for sx in (-1,1) for sz in (-1,1)]
        cyl(br,.335,.335,.03,(0,.40,.06),seg=48); cyl(bk,.32,.32,.018,(0,.425,.06),seg=56,vary=0); [ring(mat('#3a3c45',None,.3,coat=.5),r,.0035,(0,.436,.06),(HP,0,0),u=56,v=4) for r in (.29,.26,.23,.20,.17,.14)]; cyl(mat('#d9473f',None,.5),.10,.10,.008,(0,.438,.06),seg=28); cyl(br,.012,.012,.04,(0,.455,.06),seg=8)
        rod(br,(.45,.2,.1),(.58,.2,.1),.018,8); rod(br,(.58,.2,.1),(.58,.05,.1),.018,8); rod(dk,(.565,.05,.1),(.68,.05,.1),.028,9)
        tube(br,[(-.02,.47,.22),(-.18,.52,.05),(-.26,.55,-.18),(-.22,.62,-.30)],.022,9,6); cyl(br,.055,.055,.045,(.0,.468,.23),(HP*.0,0,0),seg=16); cyl(br,.07,.08,.12,(-.22,.43,-.30),seg=18)
        # the horn: grows out of the neck, twelve soft folds, a lip with a wave
        path=soft([(-.22,.45,-.30),(-.24,.80,-.36),(-.16,1.08,-.33),(.02,1.26,-.16),(.20,1.38,.06)],8); n=len(path); u=96; HR=lambda t:.045+.03*t+.50*t**4.2
        def horn(m,off):
            bm=bmesh.new(); R=[]; up=Vector((0,0,1)); 
            for i,p in enumerate(path):
                t=(path[min(n-1,i+1)]-path[max(0,i-1)]).normalized(); s=t.cross(up).normalized(); up=s.cross(t).normalized(); k=i/(n-1); r=HR(k)+off; fo=k**3
                R.append([bm.verts.new(p+t*(.05*fo*abs(math.cos(a*6)))+(s*math.cos(a)+up*math.sin(a))*r*(1+.075*fo*(abs(math.cos(a*6))-.5))) for a in [TAU*j/u for j in range(u)]])
            for A,B in zip(R,R[1:]):
                for j in range(u): bm.faces.new((A[j],A[(j+1)%u],B[(j+1)%u],B[j]))
            L=[v.co.copy() for v in R[-1]]; pour(bm,m,vary=0); return L
        L=horn(mat('#1f7a78',None,.3,coat=.6),0); tube(br,L,.013,6,1,True); horn(mat('#2f9a92',None,.35,coat=.5),-.006)
# ---- 10 the night train: over the stone arches, its window lit ----
def train():
    disc(mat('#46608a','grass',.95),.93,0,.05); stn=mat('#dcd3c2','stone',.85); X=.80; top=.62
    S=[(-X,0)]; 
    for cx in (-.52,0,.52):
        hw=.175; S+=[(cx-hw,0)]+[(cx-math.cos(a)*hw,.24+math.sin(a)*hw*1.05) for a in [math.pi*k/12 for k in range(13)]]+[(cx+hw,0)]
    S+=[(X,0),(X,top),(-X,top)]; plate(stn,S,.42,(0,.04,-.02))
    for cx in (-.52,0,.52):
        for z in (.195,): archstones(mat('#c9bea9','stone',.85),cx,.175,.28,z,n=9,t=.055,d=.02,low=.27)
    box(mat('#c9bea9','stone',.85),1.66,.05,.50,(0,top+.05,-.02),r=.012); [box(stn,1.64,.075,.045,(0,top+.10,-.02+s*.225),r=.012) for s in (-1,1)]; bl=mat('#6d655c','soil',.95); box(bl,1.60,.03,.38,(0,top+.085,-.02),r=0)
    for i in range(15): box(mat('#6f4a30','wood',.8),.05,.025,.34,(-.77+.11*i,top+.105,-.02),r=.006)
    rl=mat('#aab2bd',None,.3,metal=.85); [box(rl,1.60,.03,.022,(0,top+.13,-.02+s*.125),r=.004) for s in (-1,1)]
    y=top+.145; rd=mat('#a32638',None,.28,coat=.6); bk=mat('#24262e',None,.45,coat=.3); br=mat('#e8b04e',None,.25,metal=.9); glow=mat('#ffd98a',None,.6,glow=2.2)
    with at((-.02,y,-.02)):
        box(bk,1.16,.07,.25,(-.02,.13,0),r=.015); 
        for s in (-1,1):
            for x,r in ((-.40,.115),(-.13,.115),(.14,.115),(.36,.075),(.52,.075)):
                with at((x,r,s*.145)): ring(rd,r-.022,.022,(0,0,0),u=24,v=6); cyl(rd,.03,.03,.04,(0,0,0),(HP,0,0),seg=10); [rod(rd,(0,0,0),(math.cos(a)*(r-.02),math.sin(a)*(r-.02),0),.009,5) for a in [k/8*TAU for k in range(8)]]
            rod_box(rl,(-.42,.085,s*.178),(.17,.085,s*.178),.032,.014)
        cyl(rd,.165,.165,.72,(.12,.335,0),(0,0,HP),seg=30,bev=.004,vary=0); cyl(bk,.172,.172,.16,(.51,.335,0),(0,0,HP),seg=30,vary=0); cyl(bk,.13,.13,.02,(.595,.335,0),(0,0,HP),seg=26); ball(br,.022,(.61,.335,0)); [ring(br,.167,.008,(x,.335,0),(0,HP,0),u=30,v=5) for x in (-.14,.05,.24,.42)]
        lathe(bk,[(.055,0),(.05,.03),(.048,.17),(.075,.20),(.078,.225),(.05,.225)],(.50,.48,0),seg=20); lathe(br,[(.075,0),(.07,.06),(.045,.10),(0,.115)],(.16,.48,0),seg=20); lathe(br,[(.045,0),(.04,.06),(.02,.085),(0,.09)],(-.04,.485,0),seg=16)
        box(rd,.34,.36,.36,(-.40,.35,0),r=.02,seg=2,vary=0); box_M2(bk,(.44,.045,.44),T((-.40,.565,0)),r=.02)
        for s in (-1,1): box(glow,.17,.14,.012,(-.40,.44,s*.180),r=.004); [box(br,.19,.012,.012,(-.40,.44+k*.078,s*.186),r=0) for k in (-1,1)]; [box(br,.012,.165,.012,(-.40+k*.09,.44,s*.186),r=0) for k in (-1,0,1)]
        [cyl(glow,.034,.034,.012,(-.228,.47,s*.11),(0,0,HP),seg=14) for s in (-1,1)]
        box(rd,.05,.10,.36,(.63,.13,0),r=.012); [cyl(bk,.034,.034,.05,(.67,.14,s*.12),(0,0,HP),seg=14) for s in (-1,1)]; cyl(br,.045,.05,.06,(.60,.545,0),(0,0,-HP),seg=16); cyl(glow,.038,.038,.01,(.634,.545,0),(0,0,HP),seg=16)
        box(br,.30,.012,.012,(-.40,.24,.186),r=0)
    sm=mat('#f4f2f6',None,1); q=random.Random(8)
    for i,(x,yy,r) in enumerate([(.46,.80,.07),(.41,.90,.10),(.31,.995,.125),(.17,1.07,.145),(.0,1.115,.15),(-.17,1.14,.135),(-.32,1.15,.105),(-.44,1.15,.07)]):
        for k in range(3): ball(sm,r*(.72+.28*q.random()),(x+(q.random()-.5)*r*.7,y+yy+(q.random()-.5)*r*.7,-.02+(k-1)*r*.55),u=16,v=11,vary=0)
    pin=mat('#2f5f52',None,.85)
    for x,z,s in ((-.70,.50,1),(-.48,.66,.75),(.66,.52,.9),(.44,.72,.65)):
        cyl(mat('#5f4030',None,.9),.025*s,.025*s,.1*s,(x,.09,z)); [lathe(pin,[(.15*s*(1-.25*k),0),(.02*s,.19*s),(0,.2*s)],(x,.11+.10*s*k,z),seg=12) for k in range(3)]
# ---- 11 the snowy lodge: milk and honey ----
def milkhoney(snow=True):
    sn=mat('#f3f8ff',None,.9)
    disc(mat('#eaf2fb',None,.9),.93,0,.05)
    with rough(.05,2.2,5):
        for a,r,s in ((.4,.78,.17),(1.1,.82,.13),(2.2,.8,.16),(3.1,.76,.2),(4.0,.74,.2),(5.0,.78,.18),(5.8,.80,.15)): ball(sn,s,(math.cos(a)*r*.98,.05,math.sin(a)*r*.98),(1.25,.55,1),(0,-a,0),u=20,v=12,vary=0)
    wd=mat('#b47a45','wood',.6,coat=.15); bk=mat('#7a4c2c','bark',.95)
    lathe(bk,[(.76,.30),(.775,.33),(.775,.40),(.76,.43)],seg=48,vary=0); lathe(mat('#d9a86a','wood',.6),[(.76,.43),(.745,.437),(0,.437)],seg=48,along=0,vary=0); [ring(mat('#b98347',None,.7),r,.005,(.02,.437,.01),(HP,0,0),u=44,v=4,vary=0) for r in (.62,.47,.33,.19)]; lathe(bk,[(0,.31),(.76,.30)],seg=48)
    for i in range(3): a=i/3*TAU-HP; rod(wd,(math.cos(a)*.66,.02,math.sin(a)*.66),(math.cos(a)*.50,.32,math.sin(a)*.50),.06,10)
    Y=.44
    # the jug: pale blue enamel, a cream rim, full to the neck
    en=mat('#8fc4e8',None,.2,coat=.8); wh=mat('#fffdf6',None,.25,coat=.6); bl=mat('#fff4dc',None,.3,coat=.6)
    with at((-.37,Y,-.06),(0,-.22,0),1.08):
        prof=[(.225,0),(.262,.03),(.29,.14),(.292,.28),(.258,.45),(.205,.60),(.19,.72),(.205,.83),(.232,.90)]; pr=[p.to_tuple()[:2] for p in soft([(a,b,0) for a,b in prof],5)]; u=56
        def lip(a,y): k=max(0,math.cos(a))**9*max(0,min(1,(y-.55)/.35))**1.5; return 1+.50*k,.045*k
        for inner,mm in ((0,en),(1,wh)):
            bm=bmesh.new(); R=[]
            for r,y in ([(.001,0)]+pr if not inner else [p for p in pr if p[1]>.55]): R.append([bm.verts.new(((r-.016*inner)*lip(a,y)[0]*math.cos(a),y+lip(a,y)[1],(r-.016*inner)*math.sin(a))) for a in [TAU*j/u for j in range(u)]])
            for A,B in zip(R,R[1:]):
                for j in range(u): q=(A[j],B[j],B[(j+1)%u],A[(j+1)%u]); bm.faces.new(q if not inner else q[::-1])
            pour(bm,mm,vary=0)
        r,y=pr[-1]; tube(bl,[(r*lip(a,y)[0]*math.cos(a),y+lip(a,y)[1],r*math.sin(a)) for a in [TAU*j/u for j in range(u)]],.017,7,1,True,vary=0)
        milk=mat('#ffffff',None,.2,coat=.5,glow=.1); plate(milk,[((.198*lip(a,.74)[0]-.016)*math.cos(a),(.198*lip(a,.74)[0]-.016)*math.sin(a)) for a in [TAU*j/40 for j in range(40)]],.01,(0,.845,0),(-HP,0,0),vary=0)
        tube(en,[(-.20,.80,0),(-.36,.83,0),(-.46,.68,0),(-.42,.44,0),(-.28,.28,0)],lambda t:.034-.006*math.sin(t*math.pi),10,6,vary=0); [ring(bl,rr,.010,(0,yy,0),(HP,0,0),u=48,v=5,vary=0) for yy,rr in ((.20,.293),(.24,.294))]
    # the jar of honey, open, the dipper laid across it
    HO=mat('#ffae22',None,.05,coat=1,glow=.10)
    with at((.27,Y,.02),(0,0,0),1.12):
        hn=fade([(0,'#cf6d0e'),(.5,'#ee9a1c'),(1,'#ffc040')],.44,1.0,None,.08,coat=1,glow=.10); lathe(hn,[p.to_tuple()[:2] for p in soft([(.24,0,0),(.275,.03,0),(.288,.12,0),(.288,.32,0),(.268,.42,0),(.22,.465,0)],4)],seg=48,vary=0,sharp=0); gl=mat('#fff3cf',None,.1,coat=1); ring(gl,.222,.022,(0,.49,0),(HP,0,0),u=40,v=8,vary=0); ring(gl,.230,.012,(0,.452,0),(HP,0,0),u=40,v=6,vary=0)
        cyl(HO,.206,.206,.012,(0,.478,0),seg=36,vary=0)
        for a,l,r in ((2.05,.15,.024),(2.5,.09,.02)): tube(HO,[(math.cos(a)*.20,.505,math.sin(a)*.20),(math.cos(a)*.248,.508,math.sin(a)*.248),(math.cos(a)*.262,.45,math.sin(a)*.262),(math.cos(a)*.298,.45-l*.6,math.sin(a)*.298),(math.cos(a)*.296,.45-l,math.sin(a)*.296)],lambda t,r=r:r*(.8+.5*t**3),9,5,vary=0)
        with at((0,.18,0),(0,-.12,0)):
            sheet(mat('#fff4dc',None,.7),lambda a,b:(.292*math.sin((a-.5)*.98),(b-.5)*.19,.292*math.cos((a-.5)*.98)),14,1,vary=0); H=[(.055*(math.sin(t)**3),.0035*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in [k/26*TAU for k in range(26)]][::-1]; plate(mat('#e2574c',None,.6),H,.008,(0,.005,.297))
        a=Vector((-.36,.60,-.42)); b=Vector((.20,.545,.27)); d=(b-a).normalized(); rod(wd,a,b,.024,10); ball(wd,.036,a)
        for k,r in enumerate((.050,.070,.078,.070,.050)): p=b+d*(.018+.034*k); rod(wd,p-d*.010,p+d*.010,r,18)
        rod(wd,b,b+d*.165,.034,10); e=b+d*.085; ball(HO,.082,e-Vector((0,.012,0)),(1,.75,1),u=18,v=12,vary=0); tube(HO,[e-Vector((0,.05,0)),e-Vector((0,.20,0)),e-Vector((0,.40,0)),(e.x,.012,e.z)],lambda t:.030-.020*math.sin(min(1,t*1.15)*math.pi)**.6+.012*t,9,5,vary=0); patch(HO,e.x,e.z,.085,.062,.012,.018,n=22,seed=4)
    with at((-.12,Y,.50),(0,.25,0)):
        tw=mat('#6b4a30',None,.9); tube(tw,[(-.2,.03,0),(0,.045,.02),(.22,.03,.0)],.014,6,4); q=random.Random(5)
        for i in range(34): t=i/33; s=1 if i%2 else -1; leaf(mat(('#3f7d52','#4f9160')[i%4//2],None,.7),(-.18+.38*t,.04,.01),(.6,.35+.4*q.random(),s*.8),.13,.018,.2,q.random()*2)
        [ball(mat('#d8362f',None,.25,coat=.6),.034,p) for p in ((-.06,.065,.05),(-.005,.06,.075),(-.03,.10,.035))]
# ---- 12 blossom valley: the kite and the words on its tail ----
def kite():
    disc(mat('#8fcb62','grass',.95),.93,0,.05)
    with rough(.03,2,2): ball(mat('#8fcb62','grass',.95),.80,(0,-.02,-.05),(1,.36,.9),cut=0,u=40,v=20,vary=0)
    hill=lambda x,z:max(.05,-.02+.36*math.sqrt(max(0,.64-x*x-((z+.05)/.9)**2))); q=random.Random(7)
    for i in range(70):
        a=q.random()*TAU; r=.88*math.sqrt(q.random()); x,z=math.cos(a)*r,math.sin(a)*r
        for j in range(3): leaf(mat(('#7dbb52','#99d06a')[j%2],None,.8),(x,hill(x,z)-.01,z),(q.random()-.5,1.4,q.random()-.5),.09,.024,.2,q.random()*3)
    tr=mat('#8a5f49','bark',.95); tx,tz=-.44,-.34; ty=hill(tx,tz); tube(tr,[(tx,ty-.05,tz),(tx+.03,ty+.25,tz),(tx-.02,ty+.5,tz)],lambda t:.055-.02*t,9,4); [rod(tr,(tx+.0,ty+.36,tz),(tx+dx,ty+.58,tz+dz),.022,7) for dx,dz in ((.17,.04),(-.16,.05))]
    for i in range(24):
        a=i*2.39996; y=1-2*(i+.5)/24; k=math.sqrt(1-y*y); ball(mat(('#f7a8c4','#fbc3d6','#f490b4','#ffdce8')[i%4],None,.85),.112*(.8+.4*q.random()),(tx+math.cos(a)*k*.21,ty+.60+y*.13,tz+math.sin(a)*k*.19),u=12,v=9,vary=.05)
    pt=mat('#fbbdd2',None,.7)
    for i in range(20): a=q.random()*TAU; r=.85*math.sqrt(q.random()); x,z=math.cos(a)*r,math.sin(a)*r; ball(pt,.028,(x,hill(x,z)+.03,z),(1.2,.25,.8),(0,a,.2),u=8,v=5,vary=.1)
    # the kite stands on its own string: a wire, painted white
    K=(.26,1.80,.12); R=(0.05,-.22,-.30); M=T(K,R); ti=(.0,.44,0); C_=['#f2564b','#ffc63f','#2fa7a0','#3f82d0']; P=dict(t=(0,.44),l=(-.33,.08),r=(.33,.08),b=(0,-.52),m=(0,.08))
    with at(K,R):
        for (a,b),c in zip((('t','l'),('r','t'),('b','r'),('l','b')),C_): 
            A,B,O=P[a],P[b],P['m']; sheet(mat(c,'linen',.8),lambda u,v,A=A,B=B,O=O:(O[0]+(A[0]-O[0])*u*(1-v)+(B[0]-O[0])*u*v,O[1]+(A[1]-O[1])*u*(1-v)+(B[1]-O[1])*u*v,.05*(1-u)-.0),6,6,vary=0)
        w=mat('#fff3dc',None,.6); tube(w,[(0,.45,.006),(0,.26,.034),(0,.08,.058),(0,-.22,.034),(0,-.53,.006)],.012,6,3); tube(w,[(-.34,.08,.0),(0,.08,.055),(.34,.08,.0)],.012,6,4); tube(w,[(*P[k],0) for k in ('t','r','b','l')],.012,6,1,True)
        # a smiling sun? no: a plain white ring where the spars cross
        ring(w,.05,.012,(0,.08,.065),u=18,v=6)
    b=M @ Vector((0,-.52,0)); m_=M @ Vector((0,.08,.06)); gx,gz=.52,.42; gy=hill(gx,gz)
    tube(mat('#c79a63',None,.7),[m_,(.40,1.30,.40),(.52,.80,.50),(gx,gy+.10,gz)],.008,6,8); 
    with at((gx,gy+.07,gz),(0,.3,0)): cyl(mat('#c98a4c','wood',.7),.045,.045,.20,(0,0,0),(0,0,HP),seg=12); cyl(mat('#fffaf0','linen',.9),.07,.07,.10,(0,0,0),(0,0,HP),seg=16); [cyl(mat('#c98a4c','wood',.7),.085,.085,.018,(s*.06,0,0),(0,0,HP),seg=16) for s in (-1,1)]
    tail=[b,b+Vector((-.05,-.12,.05)),b+Vector((-.20,-.17,.10)),b+Vector((-.36,-.06,.14)),b+Vector((-.53,.02,.16)),b+Vector((-.70,-.07,.16)),b+Vector((-.90,-.03,.14))]; tp=soft(tail,8); tube(mat('#f2564b',None,.8),tail,.011,6,8); pa=mat('#fff6e0',None,.8); ink=mat('#5a6b86',None,.8)
    for k,i in enumerate(range(7,len(tp)-1,8)):
        p=tp[i]; c=C_[(k+1)%4]
        with at(p,(0,0,(-.25,.2,-.1,.25,-.2,.1)[k%6])):
            for s in (-1,1): plate(mat(c,'linen',.8),[(0,0),(s*.075,.045),(s*.075,-.035)][::s],.012,(0,.015,.004))
            box(pa,.105,.13,.010,(0,-.085,.008),r=.004); [box(ink,l,.010,.004,(0,-.055-.028*j,.015),r=0) for j,l in enumerate((.07,.055,.065))]
# ---- 13 the old library: a tower of books, its reading room on top ----
def books():
    disc(mat('#e6dcc8','stone',.85),.93,0,.05); [ring(mat('#cfc2a8','stone',.85),r,.008,(0,.052,0),(HP,0,0),u=60,v=5) for r in (.86,.80)]
    y=.05; pg=mat('#fbf0d8','linen',.9); B=[('#8c2f39',1.22,.90,.21,.10),('#2f5f7f',1.12,.84,.17,-.16),('#c98a2e',1.08,.80,.15,.22),('#3f7a5a',1.02,.78,.19,-.08),('#6b4a8c',.98,.76,.14,.14)]
    for k,(c,w,d,h,r) in enumerate(B):
        cv=mat(c,'linen',.6,coat=.1); 
        with at((0,y,0),(0,r,0)):
            box(cv,w,.026,d,(0,.013,0),r=.01); box(cv,w,.026,d,(0,h-.013,0),r=.01); box(pg,w-.07,h-.05,d-.06,(0,h/2,-.0),r=.006,vary=0)
            back=[(math.cos(a)*.05,math.sin(a)*h/2) for a in [-HP+math.pi*i/8 for i in range(9)]]; zs=d/2
            sheet(cv,lambda u,v:(-w/2+w*u,h/2+math.sin((v-.5)*math.pi)*h/2,zs-.012+math.cos((v-.5)*math.pi)*.045),2,10,vary=0)      # the spine looks to the front
            gd=mat('#f0cf84',None,.4,metal=.5)
            for x in (-.40,-.34,.34,.40): sheet(gd,lambda u,v,x=x:(x*w+(u-.5)*.016,h/2+math.sin((v-.5)*math.pi)*h/2*.99,zs-.010+math.cos((v-.5)*math.pi)*.047),1,10,vary=0)
            if k in (0,3): box(gd,.30,.018,.01,(0,h/2+.02,zs+.034),r=0); box(gd,.20,.014,.01,(0,h/2-.02,zs+.034),r=0)
            [box(mat('#e4d5b4',None,.9),.004,.008,d-.1,(sx*(w/2-.033),h*(.3+.13*i),0),r=0) for i in range(4) for sx in (-1,1)]
        y+=h
    # a ribbon that hangs out
    st=mat('#f1e8d6','stone',.7); cyl(st,.40,.40,.05,(0,y+.025,0),seg=48); cyl(st,.36,.36,.04,(0,y+.07,0),seg=48); y+=.09
    for i in range(8): a=(i+.5)/8*TAU; x,z=math.cos(a)*.285,math.sin(a)*.285; cyl(st,.030,.026,.36,(x,y+.20,z),seg=12); box(st,.075,.03,.075,(x,y+.015,z),(0,-a,0),r=.006); box(st,.075,.03,.075,(x,y+.385,z),(0,-a,0),r=.006)
    ball(mat('#ffe2a0',None,.6,glow=2.0),.055,(0,y+.23,0)); cyl(st,.03,.04,.17,(0,y+.09,0),seg=12); cyl(st,.36,.36,.055,(0,y+.425,0),seg=48); cyl(st,.385,.385,.025,(0,y+.462,0),seg=48)
    gr=mat('#6fb59a',None,.5,coat=.15); lathe(gr,[(.335,.47),(.33,.53),(.29,.64),(.21,.735),(.10,.79),(0,.80)],(0,y,0),seg=40,vary=0); [tube(mat('#8fcbb2',None,.5),[(math.cos(a)*r*1.01,y+h,math.sin(a)*r*1.01) for r,h in ((.335,.475),(.33,.53),(.29,.64),(.21,.735),(.10,.79),(0.01,.803))],.010,5,3) for a in [i/12*TAU for i in range(12)]]; cyl(st,.05,.045,.06,(0,y+.82,0),seg=14); ball(mat('#e8b04e',None,.3,metal=.8),.035,(0,y+.875,0))
    ld=mat('#c4824a','wood',.65); a=Vector((.47,.05,.80)); b=Vector((.33,1.02,.485)); d=(b-a); side=Vector((1,0,0))*.095
    for s in (-1,1): rod_box(ld,a+side*s,b+side*s+d*.06,.034,.034)
    for i in range(8): p=a+d*((i+.6)/8); rod(ld,p-side*1.05,p+side*1.05,.015,7)
# ---- 14 the lake: a paper boat with a light ----
def boat():
    wt=mat('#2b7f9f',None,.06,coat=1); disc(wt,.93,0,.06,vary=0)
    for r in (.72,.80): ring(mat('#7fcfe0',None,.1,coat=.8),r,.007,(0,.061,.05),(HP,0,0),(1,.72,1),u=64,v=5,vary=0)
    pa=mat('#fffdf6',None,.85); in_=mat('#ffe6b8',None,.9,glow=.35); 
    with at((0,-.03,-.02),(0,-.42,.03),1.30):
        def poly(m,P,t=.012):
            bm=bmesh.new(); V=[Vector(p) for p in P]; n=(V[1]-V[0]).cross(V[2]-V[0]).normalized()*t; A=[bm.verts.new(v) for v in V]; B=[bm.verts.new(v-n) for v in V]; k=len(V); [(bm.faces.new((A[0],A[i],A[i+1])),bm.faces.new((B[0],B[i+1],B[i]))) for i in range(1,k-1)]; [bm.faces.new((A[i],B[i],B[(i+1)%k],A[(i+1)%k])) for i in range(k)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,m,smooth=False,vary=0)
        for s in (-1,1):
            z=s*.30; poly(pa,[(-.40,0,0),(0,0,s*.10),(0,.36,z),(-.72,.50,0)]); poly(pa,[(.40,0,0),(0,0,s*.10),(0,.36,z),(.72,.50,0)])
            # the fold turned down along the rim
            poly(pa,[(-.72,.503,s*.004),(0,.363,z*1.03),(0,.27,z*1.0),(-.62,.41,s*.045)],.008); poly(pa,[(.72,.503,s*.004),(0,.363,z*1.03),(0,.27,z*1.0),(.62,.41,s*.045)],.008)
        poly(in_,[(-.50,.25,0),(0,.16,.165),(.50,.25,0),(0,.16,-.165)])
        poly(pa,[(-.33,.22,0),(.33,.22,0),(0,.92,0)],.016); poly(mat('#efe6d2',None,.9),[(-.012,.22,.004),(.012,.22,.004),(0,.92,.004)],.004)
        for x,z in ((-.20,.07),): cyl(mat('#f6e3b4',None,.6),.042,.046,.10,(x,.26,z),seg=18); flame(x,.31,z,.034,.13,[(0,'#fff6c8'),(.5,'#ffd45c'),(1,'#ff9a3a')],.2,5)
    lp=mat('#5fae5f',None,.5,coat=.3)
    for x,z,r,a0 in ((.60,.52,.17,.4),(.80,.28,.10,2.2),(-.62,.56,.14,3.6),(-.36,.76,.10,5.)):
        plate(lp,[(0,0)]+[(math.cos(a0+.25+t*(TAU-.5))*r,math.sin(a0+.25+t*(TAU-.5))*r) for t in [i/22 for i in range(23)]],.012,(x,.068,z),(-HP,0,0),vary=.1)
    with at((.60,.075,.50)):
        for k,(n,l,t) in enumerate(((8,.115,.35),(6,.095,.9),(4,.07,1.6))):
            for i in range(n): a=(i+.5*k)/n*TAU; leaf(mat(('#ffd3e2','#ffe6ee','#fff4f7')[k],None,.6),(0,.005,0),(math.cos(a),t,math.sin(a)),l,.06,-.35,HP*0,0)
        ball(mat('#ffd25a',None,.6),.028,(0,.03,0))
    q=random.Random(1)
    for x,z,n in ((-.40,-.76,9),(.68,-.50,8),(-.12,-.82,5)):
        for i in range(n): a=q.random()*TAU; h=.42+.4*q.random(); X,Z=x+.09*(q.random()-.5)*2,z+.07*(q.random()-.5)*2; e=(X+math.cos(a)*.10,.05+h,Z+math.sin(a)*.06); tube(mat(('#5f9f58','#79b565')[i%2],None,.7),[(X,.04,Z),(X+math.cos(a)*.02,.05+h*.6,Z),e],lambda t:.013*(1-.6*t),5,3); (cyl(mat('#7a4a2c',None,.9),.026,.026,.13,(e[0],e[1],e[2]),(0,0,-math.cos(a)*.2),seg=10) if i%3==0 else None)
# ---- 15 the Mountain: the way up, and the hall on top ----
def dove(pos,rot,s):
    w=mat('#ffffff',None,.8)
    with at(pos,rot,s):
        ball(w,.10,(0,0,0),(.78,.75,1.5),u=18,v=12,vary=0); ball(w,.062,(0,.075,.135),u=14,v=10,vary=0); lathe(mat('#f2b36a',None,.6),[(.018,0),(0,.05)],(0,.07,.188),(HP,0,0),seg=8); [ball(mat('#2b2c33',None,.3),.010,(x*.045,.09,.172),u=7,v=5) for x in (-1,1)]
        plate(w,[(-.03,0),(.03,0),(.085,.17),(.03,.20),(-.03,.20),(-.085,.17)],.014,(0,.01,-.13),(-HP+.12,0,0),vary=0)
        for q in (-1,1): plate(w,[(0,.075),(.16,.085),(.31,.03),(.36,-.05),(.25,-.055),(.22,-.085),(.13,-.08),(.10,-.105),(0,-.075)],.016,(q*.045,.045,.01),(-HP,0,.62) if q>0 else (-HP,0,math.pi-.62),(1,1 if q>0 else -1,1),sub=2,vary=0)
def mountain():
    disc(mat('#7dbb52','grass',.95),.93,0,.05); H=1.50
    def rad(y,a): t=max(0,min(1,y/H)); r=.735*(1-t)**1.15*(1-.28*t)+.235; f=(1-t)**.5; return r*(1+.10*f*noise.noise((math.cos(a)*1.6+3,y*1.7,math.sin(a)*1.6))+.045*f*noise.noise((math.cos(a)*5,y*4.5,math.sin(a)*5+2)))*(.90 if y<.02 else 1)
    m=fade([(0,'#6fb04a'),(.36,'#83c058'),(.47,'#9ccb7a'),(.50,'#dcebee'),(.75,'#eef5fa'),(1,'#ffffff')],0,H,'plaster',.9); u,v=72,44; sheet(m,lambda a,b:(lambda A,y:(math.cos(-A)*rad(y,A),.03+y,math.sin(-A)*rad(y,A)))(a*TAU,b*H),u,v,vary=0); 
    lathe(mat('#ffffff',None,.9),[(rad(H,0)*1.05,H+.0),(rad(H,0)*1.06,H+.05),(.20,H+.065),(0,H+.065)],(0,.02,0),seg=40,vary=0)
    # the road winds up twice; the river comes down the front
    on=lambda A,y,o=0:Vector((math.cos(-A)*(rad(y,A)+o),.03+y,math.sin(-A)*(rad(y,A)+o))); sand=mat('#f0d59a','sand',.95); n=110; A0=-HP+.35
    def strip(m,f,n,wd,o):
        """a band that lies on the slope"""
        bm=bmesh.new(); L=[]
        for i in range(n+1):
            A,y=f(i/n); L.append([bm.verts.new(p) for p in (on(A,y-.055,-.012),on(A,y-.012,.050),on(A,y,.052),on(A,y+.012,-.03))])
        for P,Q in zip(L,L[1:]):
            for j in range(3): bm.faces.new((P[j],P[j+1],Q[j+1],Q[j]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,m,vary=0)
    road=lambda t:(A0+t*2.25*TAU,.055+(H-.06)*t**.92); strip(sand,road,n,.030,.022)
    wa=mat('#4fb4dc',None,.08,coat=1); fo=mat('#eefbff',None,.4); ra=lambda t:-HP-.42+.16*math.sin(t*7)*(1-t)+.12*t
    bm=bmesh.new(); L=[]; N=46
    for i in range(N+1): t=i/N; y=.02+(H-.0)*t; A=ra(t); w=.075-.035*t; L.append([bm.verts.new(on(A+dx/max(.2,rad(y,A)),y,o)) for dx,o in ((-w,-.004),(-w*.6,.031),(w*.6,.031),(w,-.004))])
    for P,Q in zip(L,L[1:]):
        for j in range(3): bm.faces.new((P[j],Q[j],Q[j+1],P[j+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,wa,vary=0)
    p=on(ra(0),.02,.09); patch(wa,p.x,min(p.z,.80),.20,.10,.056,.02,seed=3)
    # small bridges where the road crosses the river
    q=random.Random(12); g1=[mat(c,None,.85) for c in ('#4f9648','#5fa653','#438a44')]; g2=mat('#f6fbff',None,.9); tk=mat('#7a5238',None,.9); k=0
    for i in range(900):
        t=q.random()**1.25; y=.03+t*(H-.22); A=q.random()*TAU
        rt=[road(j/n) for j in range(n+1)]; 
        if min(abs(((A-a+math.pi)%TAU)-math.pi)*rad(y,A)*.0+(abs(y-yy) if y>yy-.02 else max(0,yy-y-.09)) if abs(((A-a+math.pi)%TAU)-math.pi)<.06 else 9 for a,yy in rt)<.065 or abs(((A-ra(y/H)+math.pi)%TAU)-math.pi)*rad(y,A)<.13: continue
        p=on(A,y,-.015); s=(1.05+.45*q.random())*(1-.35*t); m1=g1[i%3] if y/H<.46+.07*q.random() else g2; k+=1
        if i%3: ball(m1,.050*s,(p.x,p.y+.055*s,p.z),(1,.95,1),u=9,v=6,vary=.08); rod(tk,p,p+Vector((0,.03,0)),.010,4)
        else: lathe(m1,[(.045*s,.01),(.032*s,.055*s),(.008,.13*s),(0,.135*s)],p,seg=8,vary=.08)
        if k>230: break
    # the hall: white stone, golden arch, two towers with blue domes
    wh=mat('#fffaf0',None,.6); gd=mat('#efb63f',None,.28,metal=.75); bl=mat('#4a92d6',None,.35,coat=.4); dr=mat('#a86a34','wood',.7)
    with at((0,H+.08,0),(0,.12,0),1.12):
        box(wh,.40,.025,.30,(0,.0,0),r=.006); box(wh,.26,.17,.17,(0,.09,-.01),r=.008); lathe(wh,[(.10,0),(.095,.04),(.07,.075),(.03,.095),(0,.10)],(0,.17,-.01),seg=24); lathe(bl,[(.105,.0),(.10,.045),(.072,.085),(.03,.106),(0,.11)],(0,.175,-.01),seg=24,vary=0); ball(gd,.016,(0,.295,-.01))
        D=[(-.04,0),(.04,0)]+[(math.cos(a)*.04,.07+math.sin(a)*.04) for a in [math.pi*i/8 for i in range(9)]]; plate(dr,D,.012,(0,.012,.078)); ring(gd,.052,.010,(0,.082,.083),u=16,v=6,arc=math.pi); [box(gd,.018,.075,.02,(s*.052,.045,.083),r=.003) for s in (-1,1)]; ring(gd,.10,.011,(0,.145,.078),u=22,v=6,arc=math.pi)
        for s in (-1,1): cyl(wh,.036,.034,.30,(s*.155,.16,.02),seg=16); ring(gd,.037,.007,(s*.155,.30,.02),(HP,0,0),u=16,v=5); lathe(bl,[(.042,0),(.040,.03),(.025,.06),(0,.075)],(s*.155,.31,.02),seg=16,vary=0); ball(gd,.011,(s*.155,.392,.02))
    wr=mat('#e9eef2',None,.5)
    for pos,rot,foot in (((-.52,1.26,.38),(-.10,.45,.10),(-.36,.95,.22)),((.56,1.02,.40),(-.1,-.75,-.12),(.42,.62,.28))): tube(wr,[foot,(foot[0]*1.15,(foot[1]+pos[1])/2,foot[2]*1.2),pos],.006,5,5); dove(pos,rot,.80)
SET=[('village','The village square','마을 광장','bell',bell),('harvest','Harvest','추수 들판','cart',cart),('circuit','Race day circuit','경주장','finish',circuit),('beach','Beach road','해변 도로','wave',wave),('outback','Outback','아웃백','waterhole',outback),
 ('camp','The forest camp','숲속 캠프','campfire',camp),('bridge','Harbour Bridge','하버 브리지','flags',bridge),('city','Night city','밤의 도시','tiles',city),('study','The detective’s room','탐정의 방','gramophone',gramophone),('train','The night train','야간열차','train',train),
 ('lodge','The snowy lodge','눈 내리는 산장','milkhoney',milkhoney),('blossom','Blossom valley','꽃 피는 골짜기','kite',kite),('library','The old library','오래된 도서관','books',books),('lake','The lake','산 아래 호수','boat',boat),('mountain','The Mountain','산','mountain',mountain)]

# ---- parts used again by real_bits.py ----
def cart_only():
    w=mat('#b9793f','wood',.65); d=mat('#8f5a2e','wood',.7); 
    with at((-.08,.02,-.08),(0,-.28,0)):
        box(w,1.05,.05,.62,(0,.47,0),r=.012)
        for s in (-1,1):
            for k in range(2): box(w,1.13+.04*k,.125,.045,(0,.565+.145*k,s*(.325+.03*k)),(s*.2,0,0),r=.014,vary=.14); box(w,.045,.125,.66+.05*k,(s*(.535+.025*k),.565+.145*k,0),(0,0,-s*.18),r=.014,vary=.14)
            for x in (-.42,.42): box(d,.06,.36,.05,(x,.62,s*.385),(s*.2,0,0),r=.012)
            with at((.05,.36,s*.475)):
                ring(d,.30,.036,(0,0,0),u=36,v=8); ring(mat('#5b5f68',None,.4,metal=.6),.335,.014,(0,0,0),u=36,v=6,flat=2.4); cyl(d,.07,.07,.12,(0,0,0),(HP,0,0),seg=14); cyl(mat('#d9a441',None,.35,metal=.8),.035,.035,.14,(0,0,0),(HP,0,0),seg=12)
                for i in range(8): a=i/8*TAU; rod(w,(math.cos(a)*.05,math.sin(a)*.05,0),(math.cos(a)*.28,math.sin(a)*.28,0),.017,6)
            rod_box(d,(-.45,.47,s*.24),(-1.0,.66,s*.2),.05,.05); 
        rod(d,(.05,.36,-.5),(.05,.36,.5),.03,8); rod_box(d,(-.48,.45,.0),(-.56,.06,.0),.055,.055); rod(d,(-.93,.635,-.24),(-.93,.635,.24),.024,8)
        q=random.Random(5); C_=['#df3f35','#e5524a','#d43a3a','#9cc34a','#f0b53c','#e24a3e']
        for lay,(n,rx,rz,y) in enumerate([(5,.42,.2,.72),(4,.35,.18,.87),(3,.22,0,1.01)]):
            for j in range((3,2,1,1)[lay]):
                for i in range(n):
                    x=(i/(n-1)-.5)*2*rx if n>1 else 0; z=0 if lay>1 else (j-((3,2,1,1)[lay]-1)/2)*(.19); apple(x+q.random()*.03,y+q.random()*.02,z+q.random()*.03,.107,C_[q.randrange(6)],q.random()*6,lay>0)
    sk=mat('#dcc193','linen',.95)
    with at((.60,.05,.36),(0,.4,0)):
        with rough(.03,5,3): lathe(sk,[(0,0),(.17,0),(.225,.06),(.235,.18),(.2,.31),(.11,.385),(.085,.405),(.13,.46),(.17,.50),(.12,.49),(0,.42)],seg=26,vary=0)
        ring(mat('#c9473f',None,.8),.092,.02,(0,.405,0),(HP,0,0),u=20,v=6)
        # the verse is on the sack: three lines of writing
        for i,l in enumerate((.17,.2,.13)): sheet(mat('#7b5230',None,.8),lambda u,v,i=i,l=l:((.246)*math.sin((u-.5)*l/.24),.235-.05*i+(v-.5)*.016,.246*math.cos((u-.5)*l/.24)),8,1,vary=0)
    apple(.16,.15,.68,.1,'#df3f35',1.0); apple(-.42,.15,.62,.095,'#9cc34a',2.4)
def wave_only():
    # looked at along the beach: the wave rises on the left, curls over to the right and runs out on the sand
    P=[(-.90,.02),(-.84,.16),(-.72,.42),(-.56,.78),(-.32,1.16),(.02,1.42),(.38,1.46),(.68,1.28),(.82,.98),(.78,.76),(.70,.78),(.70,.94),(.58,1.10),(.36,1.14),(.14,1.02),(.00,.78),(-.02,.52),(.08,.31),(.28,.17),(.55,.09),(.80,.05)]
    Q=soft([(x,y,0) for x,y in P],5); n=len(Q); nz=40; W=.44
    m=fade([(0,'#1b7fb4'),(.3,'#2b9fca'),(.6,'#4fc3d9'),(.82,'#93e0e2'),(1,'#dff7f4')],0,1.5,None,.12,coat=.7)
    def pt(p,t):
        h=(1-max(0,-t)**2.2*.78)*(1-max(0,t)**5*.12); return (p.x*.90*(1-.16*max(0,-t)**2)*(1-.06*max(0,t)**3),.03+p.y*h,t*W-.04+.10*(p.y/1.4)*(1 if t<0 else .3))
    bm=bmesh.new(); R=[]
    for i in range(nz+1): t=-1+2*i/nz; R.append([bm.verts.new(pt(p,t)) for p in Q])
    for A,B in zip(R,R[1:]):
        for j in range(n-1): bm.faces.new((A[j],B[j],B[j+1],A[j+1]))
    pour(bm,m,vary=0)
    # its two ends are closed, the near one like a cut through the water, in bands from deep to light
    from mathutils.geometry import tessellate_polygon
    for t in (-1,1):
        O=[Vector(pt(p,t)) for p in Q]; bm=bmesh.new(); V=[bm.verts.new(o) for o in O]
        for a,b,c in tessellate_polygon([[Vector((o.x,o.y,0)) for o in O]]):
            try: f=bm.faces.new((V[a],V[b],V[c]))
            except ValueError: continue
            f.normal_update()
            if f.normal.z*t<0: f.normal_flip()
        pour(bm,m,smooth=False,vary=0)
    fo=mat('#ffffff',None,.8); li=mat('#c9f3f2',None,.4); q=random.Random(6); near=lambda x,y:min(range(n),key=lambda j:(Q[j].x-x)**2+(Q[j].y-y)**2); lip=near(.76,.76)
    # light lines that follow the curl on the near end, and up its hollow
    for o,w,e in ((.075,.015,1.30),(.150,.011,1.34)):
        L=[]
        for j in range(3,near(.62,e)):
            a,b=Q[j-1],Q[j+1]; d=(b-a).normalized(); L.append(Vector(pt(Q[j]+Vector((d.y,-d.x,0))*o,1))+Vector((0,0,.004)))
        tube(li,L[::4],lambda t,w=w:w*(.3+math.sin(t*math.pi)),6,3,flat=.4,vary=0)
    for zt in (-.62,-.30,.02,.34,.66): tube(li,[Vector(pt(Q[j],zt+.03*math.sin(j*.4)))+Vector((.006,.004,0)) for j in range(near(.58,1.10),n-6,3)],.010,5,2,vary=0)
    for i in range(34):
        t=-1+2*i/33
        for j,r in ((lip,.070),(lip-3,.068),(lip-6,.062),(lip-9,.054),(lip-12,.044),(lip+3,.050)): x,y,z=pt(Q[max(0,j)],t); ball(fo,r*(.75+.55*q.random())*(.55+.45*(1+t)/2),(x+.02*q.random(),y,z),u=10,v=7,vary=0)
    for i in range(9): ball(fo,.018+.016*q.random(),(.86+.10*q.random()-.05,.60+.5*q.random(),-.1+.6*q.random()),u=8,v=6,vary=0) if False else None
    for i in range(30): z=-.62+1.24*i/29; x=min(.74+.03*math.sin(i*1.3),math.sqrt(max(.01,.90**2-z*z))-.02); ball(fo,.040+.028*q.random(),(x,.07,z),(1,.6,1),u=9,v=6,vary=0)
def letter():
    pa=mat('#fff1cf','linen',.8); rb=mat('#dc4b43',None,.6)
    with at((.34,.180,.62),(0,.35,.03),1.0):
        with at((0,0,0),(0,HP,0)):
            cyl(pa,.115,.115,.58,(0,0,0),(HP,0,0),seg=30,bev=.004,cap=False)
            for s in (-1,1): sp=[(math.cos(a)*(.02+.095*a/14),math.sin(a)*(.02+.095*a/14),s*.29) for a in [k*.5 for k in range(29)]]; tube(mat('#d9b77c',None,.8),sp,.007,5,1); cyl(mat('#f5e2b6',None,.9),.108,.108,.004,(0,0,s*.282),(HP,0,0),seg=22,bev=0)
            ring(rb,.119,.016,(0,0,0),u=30,v=6,flat=2.6)
        for s in (-1,1):
            tube(rb,[(0,.125,.0),(s*.05,.185,.02),(s*.13,.185,.03),(s*.12,.125,.03),(0,.125,.0)],.017,6,5,flat=.5); tube(rb,[(0,.125,.02),(s*.06,.10,.07),(s*.09,.03,.125)],.015,5,4,flat=.45)
        ball(rb,.030,(0,.135,.01))
    st=mat('#ef7f58','stone',.8); S=[]
    for k in range(10): a=k/10*TAU+.3; r=.13 if k%2==0 else .058; S.append((math.cos(a)*r,math.sin(a)*r))
    with at((-.34,.085,.68),(-HP+.10,.0,0)): plate(st,S,.045,sub=3); [ball(mat('#ffd2b0',None,.8),.012,(math.cos(k/5*TAU+.3)*.06,math.sin(k/5*TAU+.3)*.06,.024),u=7,v=5) for k in range(5)]
    for x,z,c in ((-.58,.60,'#f6c9c0'),(-.08,.80,'#fff3e2')): lathe(mat(c,None,.4,coat=.3),[(0,0),(.05,.01),(.065,.03),(.03,.06),(0,.07)],(x,.05,z),(.3,0,.2),seg=14)
def camp_fire():
    with rough(.05,4,3):
        for i in range(11): a=i/11*TAU; ball(mat(('#9a948c','#b3aca2','#857f78')[i%3],'stone',.9),.115,(math.cos(a)*.47,.09,math.sin(a)*.47),(1.1,.8,1),(0,-a,0),u=14,v=10)
    bk=mat('#7a4c2c','bark',.95); en=mat('#e4b77c','wood',.8)
    for i in range(5):
        a=i/5*TAU+.3; p=Vector((math.cos(a)*.36,.10,math.sin(a)*.36)); t=Vector((-math.cos(a)*.04,.40,-math.sin(a)*.04)); rod(bk,p,t,.062,10); d=(p-t).normalized(); rod(en,p,p+d*.006,.054,10)
    F=[(0,'#ffd84a'),(.35,'#ffa52e'),(.75,'#f4682a'),(1,'#e0432a')]; I=[(0,'#fff6c8'),(.5,'#ffe06a'),(1,'#ffb93a')]
    flame(0,.16,0,.20,.62,F,.6,1.6); [flame(math.cos(a)*.15,.15,math.sin(a)*.15,.11,h,F,.5,1.6,a) for a,h in ((.7,.40),(2.4,.45),(3.9,.36),(5.3,.42))]; flame(0,.15,.09,.11,.40,I,.4,2.6,2)
    pl=mat('#7a5232','wood',.85); fx=.62; fy=1.18
    for s in (-1,1): rod(pl,(s*(fx+.13),.0,0),(s*fx,fy,0),.036,9); rod(pl,(s*fx,fy-.08,0),(s*(fx+.09),fy+.10,0),.024,7); rod(pl,(s*fx,fy-.08,0),(s*(fx-.07),fy+.09,0),.022,7)
    rod(pl,(-fx-.17,fy+.035,0),(fx+.17,fy+.035,0),.030,9)
    ir=mat('#3a3d45',None,.4,metal=.7); [ring(ir,.026,.007,(0,fy-.02-.042*k,0),(0,HP*(k%2),0),(.7,1,1),u=12,v=5) for k in range(3)]
    en=mat('#2f73b8',None,.25,coat=.8); y=.76
    with at((0,y,0),(0,-2.15,0)):
        lathe(en,[(0,-.17),(.17,-.17),(.215,-.13),(.225,-.03),(.20,.07),(.14,.125),(.12,.135)],(0,0,0),seg=34,vary=0); lathe(en,[(.128,.13),(.10,.165),(.03,.185),(0,.185)],(0,0,0),seg=30,vary=0); ball(mat('#f7ecd6',None,.4,coat=.5),.030,(0,.205,0)); ring(mat('#f7ecd6',None,.35,coat=.5),.131,.010,(0,.133,0),(HP,0,0),u=30,v=6)
        tube(en,[(.17,-.07,0),(.27,-.02,0),(.31,+.07,0),(.36,+.10,0)],lambda t:.045-.018*t,10,5); tube(ir,[(-.19,+.06,0),(-.17,+.22,0),(0,+.29,0),(.17,+.22,0),(.19,+.06,0)],.013,7,6)
    q=random.Random(4); 
    for i in range(9): a=q.random()*TAU; r=.16+.22*q.random(); ball(mat('#ffc14d',None,.9,glow=4),.013+.008*q.random(),(math.cos(a)*r,.62+.85*q.random(),math.sin(a)*r),u=7,v=5)
    with at((.62,.05,.50),(0,.75,0)): cyl(bk,.10,.10,.42,(0,.09,0),(0,0,HP),seg=16); [cyl(mat('#e4b77c','wood',.8),.088,.088,.008,(s*.212,.09,0),(0,0,HP),seg=16) for s in (-1,1)]
def bridge_real():
    disc(mat('#2b8fc9',None,.55,coat=.12),.93,0,.05); q=random.Random(3)
    for i in range(16): a=q.random()*TAU; r=.5+.38*q.random(); x,z=math.cos(a)*r,math.sin(a)*r; tube(mat('#a9dcec',None,.4),[(x-.07,.054,z),(x-.02,.062,z+.012),(x+.03,.062,z-.004),(x+.08,.054,z+.01)],.008,5,3)
    st=mat('#c3b59f','stone',.9); s2=mat('#a89a86','stone',.9); sl=mat('#5f554c',None,.9); ir=mat('#87909d',None,.45,metal=.3); dk=mat('#6b7482',None,.5,metal=.3)
    for s in (-1,1):
        box(st,.30,.38,.62,(s*.70,.20,0),r=.02)
        for zz in (-1,1):
            z=zz*.235; box(st,.235,.80,.19,(s*.72,.72,z),r=.012); [box(s2,.238,.007,.193,(s*.72,.40+.095*k,z),r=0) for k in range(8)]; box(st,.265,.035,.22,(s*.72,1.13,z),r=.008); box(st,.17,.10,.135,(s*.72,1.195,z),r=.008); box(st,.19,.022,.155,(s*.72,1.25,z),r=.006); box(st,.13,.025,.095,(s*.72,1.272,z),r=.004)
            [box(sl,.022,.22,.006,(s*.72+k*.06,.93,z+.097),r=0) for k in (-1,0,1)]; [box(sl,.006,.22,.022,(s*.72+e*.119,.93,z+k*.05),r=0) for k in (-1,0,1) for e in (-1,1)]
    box(mat('#6d6f78','stone',.8),1.74,.05,.30,(0,.47,0),r=.01); [box(ir,1.72,.05,.03,(0,.49,s*.165),r=.008) for s in (-1,1)]
    N=12; up=lambda x:.66+.54*(1-(x/.60)**2); lo=lambda x:.20+.80*(1-(x/.62)**2)
    for s in (-1,1):
        z=s*.165; X=[-.59+1.18*i/N for i in range(N+1)]; tube(ir,[(x,up(x),z) for x in X],.026,7,2); tube(ir,[(x,lo(x),z) for x in X],.030,7,2)
        for i,x in enumerate(X):
            rod(dk,(x,lo(x),z),(x,up(x),z),.011,5)
            if i<N: a,b=(x,X[i+1]); rod(dk,(a,lo(a),z),(b,up(b),z),.009,5) if x<-.01 else rod(dk,(a,up(a),z),(b,lo(b),z),.009,5)
            if lo(x)>.52: rod(dk,(x,.49,z),(x,lo(x),z),.009,5)
    for i in range(1,N): x=-.59+1.18*i/N; rod(dk,(x,up(x),-.165),(x,up(x),.165),.012,5)
    wm=mat('#fff7e8',None,.45); y0=up(0); rod(wm,(0,y0-.02,0),(0,2.20,0),.026,10); ball(mat('#f2b53c',None,.3,metal=.6),.045,(0,2.21,0)); rod(mat('#c9b48a',None,.9),(.04,y0+.04,0),(.028,2.16,0),.006,5)
    w,h=.46,.27; Y,Rd,B,W_='#f7c933','#e23b35','#2457a8','#fffdf4'
    flag(.035,2.13,0,w,h,lambda u,v:Rd if u>v else Y,12,12,0); flag(.035,1.82,0,w,h,lambda u,v:B if (int(u*4)+int(v*4))%2==0 else W_,12,8,.7); flag(.035,1.51,0,w,h,lambda u,v:B if v<.5 else Rd,12,8,1.4)

# ---- more parts ----
BOOKTOP=[0]
def mh_table():
    wd=mat('#b47a45','wood',.6,coat=.15); bk=mat('#7a4c2c','bark',.95)
    lathe(bk,[(.76,.30),(.775,.33),(.775,.40),(.76,.43)],seg=48,vary=0); lathe(mat('#d9a86a','wood',.6),[(.76,.43),(.745,.437),(0,.437)],seg=48,along=0,vary=0); [ring(mat('#b98347',None,.7),r,.005,(.02,.437,.01),(HP,0,0),u=44,v=4,vary=0) for r in (.62,.47,.33,.19)]; lathe(bk,[(0,.31),(.76,.30)],seg=48)
    for i in range(3): a=i/3*TAU-HP; rod(wd,(math.cos(a)*.66,.02,math.sin(a)*.66),(math.cos(a)*.50,.32,math.sin(a)*.50),.06,10)
    Y=.44
    # the jug: pale blue enamel, a cream rim, full to the neck
    en=mat('#8fc4e8',None,.2,coat=.8); wh=mat('#fffdf6',None,.25,coat=.6); bl=mat('#fff4dc',None,.3,coat=.6)
    with at((-.37,Y,-.06),(0,-.22,0),1.08):
        prof=[(.225,0),(.262,.03),(.29,.14),(.292,.28),(.258,.45),(.205,.60),(.19,.72),(.205,.83),(.232,.90)]; pr=[p.to_tuple()[:2] for p in soft([(a,b,0) for a,b in prof],5)]; u=56
        def lip(a,y): k=max(0,math.cos(a))**9*max(0,min(1,(y-.55)/.35))**1.5; return 1+.50*k,.045*k
        for inner,mm in ((0,en),(1,wh)):
            bm=bmesh.new(); R=[]
            for r,y in ([(.001,0)]+pr if not inner else [p for p in pr if p[1]>.55]): R.append([bm.verts.new(((r-.016*inner)*lip(a,y)[0]*math.cos(a),y+lip(a,y)[1],(r-.016*inner)*math.sin(a))) for a in [TAU*j/u for j in range(u)]])
            for A,B in zip(R,R[1:]):
                for j in range(u): q=(A[j],B[j],B[(j+1)%u],A[(j+1)%u]); bm.faces.new(q if not inner else q[::-1])
            pour(bm,mm,vary=0)
        r,y=pr[-1]; tube(bl,[(r*lip(a,y)[0]*math.cos(a),y+lip(a,y)[1],r*math.sin(a)) for a in [TAU*j/u for j in range(u)]],.017,7,1,True,vary=0)
        milk=mat('#ffffff',None,.2,coat=.5,glow=.1); plate(milk,[((.198*lip(a,.74)[0]-.016)*math.cos(a),(.198*lip(a,.74)[0]-.016)*math.sin(a)) for a in [TAU*j/40 for j in range(40)]],.01,(0,.845,0),(-HP,0,0),vary=0)
        tube(en,[(-.20,.80,0),(-.36,.83,0),(-.46,.68,0),(-.42,.44,0),(-.28,.28,0)],lambda t:.034-.006*math.sin(t*math.pi),10,6,vary=0); [ring(bl,rr,.010,(0,yy,0),(HP,0,0),u=48,v=5,vary=0) for yy,rr in ((.20,.293),(.24,.294))]
    # the jar of honey, open, the dipper laid across it
    HO=mat('#ffae22',None,.05,coat=1,glow=.10)
    with at((.27,Y,.02),(0,0,0),1.12):
        hn=fade([(0,'#cf6d0e'),(.5,'#ee9a1c'),(1,'#ffc040')],.44,1.0,None,.08,coat=1,glow=.10); lathe(hn,[p.to_tuple()[:2] for p in soft([(.24,0,0),(.275,.03,0),(.288,.12,0),(.288,.32,0),(.268,.42,0),(.22,.465,0)],4)],seg=48,vary=0,sharp=0); gl=mat('#fff3cf',None,.1,coat=1); ring(gl,.222,.022,(0,.49,0),(HP,0,0),u=40,v=8,vary=0); ring(gl,.230,.012,(0,.452,0),(HP,0,0),u=40,v=6,vary=0)
        cyl(HO,.206,.206,.012,(0,.478,0),seg=36,vary=0)
        for a,l,r in ((2.05,.15,.024),(2.5,.09,.02)): tube(HO,[(math.cos(a)*.20,.505,math.sin(a)*.20),(math.cos(a)*.248,.508,math.sin(a)*.248),(math.cos(a)*.262,.45,math.sin(a)*.262),(math.cos(a)*.298,.45-l*.6,math.sin(a)*.298),(math.cos(a)*.296,.45-l,math.sin(a)*.296)],lambda t,r=r:r*(.8+.5*t**3),9,5,vary=0)
        with at((0,.18,0),(0,-.12,0)):
            sheet(mat('#fff4dc',None,.7),lambda a,b:(.292*math.sin((a-.5)*.98),(b-.5)*.19,.292*math.cos((a-.5)*.98)),14,1,vary=0); H=[(.055*(math.sin(t)**3),.0035*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in [k/26*TAU for k in range(26)]][::-1]; plate(mat('#e2574c',None,.6),H,.008,(0,.005,.297))
        a=Vector((-.36,.60,-.42)); b=Vector((.20,.545,.27)); d=(b-a).normalized(); rod(wd,a,b,.024,10); ball(wd,.036,a)
        for k,r in enumerate((.050,.070,.078,.070,.050)): p=b+d*(.018+.034*k); rod(wd,p-d*.010,p+d*.010,r,18)
        rod(wd,b,b+d*.165,.034,10); e=b+d*.085; ball(HO,.082,e-Vector((0,.012,0)),(1,.75,1),u=18,v=12,vary=0); tube(HO,[e-Vector((0,.05,0)),e-Vector((0,.20,0)),e-Vector((0,.40,0)),(e.x,.012,e.z)],lambda t:.030-.020*math.sin(min(1,t*1.15)*math.pi)**.6+.012*t,9,5,vary=0); patch(HO,e.x,e.z,.085,.062,.012,.018,n=22,seed=4)
    with at((-.12,Y,.50),(0,.25,0)):
        tw=mat('#6b4a30',None,.9); tube(tw,[(-.2,.03,0),(0,.045,.02),(.22,.03,.0)],.014,6,4); q=random.Random(5)
        for i in range(34): t=i/33; s=1 if i%2 else -1; leaf(mat(('#3f7d52','#4f9160')[i%4//2],None,.7),(-.18+.38*t,.04,.01),(.6,.35+.4*q.random(),s*.8),.13,.018,.2,q.random()*2)
        [ball(mat('#d8362f',None,.25,coat=.6),.034,p) for p in ((-.06,.065,.05),(-.005,.06,.075),(-.03,.10,.035))]
def kite_only(hill):
    # the kite stands on its own string: a wire, painted white
    K=(.42,1.92,.30); R=(0.05,-.22,-.30); M=T(K,R); ti=(.0,.44,0); C_=['#f2564b','#ffc63f','#2fa7a0','#3f82d0']; P=dict(t=(0,.44),l=(-.33,.08),r=(.33,.08),b=(0,-.52),m=(0,.08))
    with at(K,R):
        for (a,b),c in zip((('t','l'),('r','t'),('b','r'),('l','b')),C_): 
            A,B,O=P[a],P[b],P['m']; sheet(mat(c,'linen',.8),lambda u,v,A=A,B=B,O=O:(O[0]+(A[0]-O[0])*u*(1-v)+(B[0]-O[0])*u*v,O[1]+(A[1]-O[1])*u*(1-v)+(B[1]-O[1])*u*v,.05*(1-u)-.0),6,6,vary=0)
        w=mat('#fff3dc',None,.6); tube(w,[(0,.45,.006),(0,.26,.034),(0,.08,.058),(0,-.22,.034),(0,-.53,.006)],.012,6,3); tube(w,[(-.34,.08,.0),(0,.08,.055),(.34,.08,.0)],.012,6,4); tube(w,[(*P[k],0) for k in ('t','r','b','l')],.012,6,1,True)
        # a smiling sun? no: a plain white ring where the spars cross
        ring(w,.05,.012,(0,.08,.065),u=18,v=6)
    b=M @ Vector((0,-.52,0)); m_=M @ Vector((0,.08,.06)); gx,gz=.56,.52; gy=hill(gx,gz)
    tube(mat('#c79a63',None,.7),[m_,(.50,1.30,.50),(.57,.80,.57),(gx,gy+.10,gz)],.008,6,8); 
    with at((gx,gy+.07,gz),(0,.3,0)): cyl(mat('#c98a4c','wood',.7),.045,.045,.20,(0,0,0),(0,0,HP),seg=12); cyl(mat('#fffaf0','linen',.9),.07,.07,.10,(0,0,0),(0,0,HP),seg=16); [cyl(mat('#c98a4c','wood',.7),.085,.085,.018,(s*.06,0,0),(0,0,HP),seg=16) for s in (-1,1)]
    tail=[b,b+Vector((-.05,-.12,.05)),b+Vector((-.20,-.17,.10)),b+Vector((-.36,-.06,.14)),b+Vector((-.53,.02,.16)),b+Vector((-.70,-.07,.16)),b+Vector((-.90,-.03,.14))]; tp=soft(tail,8); tube(mat('#f2564b',None,.8),tail,.011,6,8); pa=mat('#fff6e0',None,.8); ink=mat('#5a6b86',None,.8)
    for k,i in enumerate(range(7,len(tp)-1,8)):
        p=tp[i]; c=C_[(k+1)%4]
        with at(p,(0,0,(-.25,.2,-.1,.25,-.2,.1)[k%6])):
            for s in (-1,1): plate(mat(c,'linen',.8),[(0,0),(s*.075,.045),(s*.075,-.035)][::s],.012,(0,.015,.004))
            box(pa,.105,.13,.010,(0,-.085,.008),r=.004); [box(ink,l,.010,.004,(0,-.055-.028*j,.015),r=0) for j,l in enumerate((.07,.055,.065))]
def books_only():
    disc(mat('#e6dcc8','stone',.85),.93,0,.05); [ring(mat('#cfc2a8','stone',.85),r,.008,(0,.052,0),(HP,0,0),u=60,v=5) for r in (.86,.80)]
    y=.05; pg=mat('#fbf0d8','linen',.9); B=[('#8c2f39',1.22,.90,.21,.10),('#2f5f7f',1.12,.84,.17,-.16),('#c98a2e',1.08,.80,.15,.22),('#3f7a5a',1.02,.78,.19,-.08),('#6b4a8c',.98,.76,.14,.14)]
    for k,(c,w,d,h,r) in enumerate(B):
        cv=mat(c,'linen',.6,coat=.1); 
        with at((0,y,0),(0,r,0)):
            box(cv,w,.026,d,(0,.013,0),r=.01); box(cv,w,.026,d,(0,h-.013,0),r=.01); box(pg,w-.07,h-.05,d-.06,(0,h/2,-.0),r=.006,vary=0)
            back=[(math.cos(a)*.05,math.sin(a)*h/2) for a in [-HP+math.pi*i/8 for i in range(9)]]; zs=d/2
            sheet(cv,lambda u,v:(-w/2+w*u,h/2+math.sin((v-.5)*math.pi)*h/2,zs-.012+math.cos((v-.5)*math.pi)*.045),2,10,vary=0)      # the spine looks to the front
            gd=mat('#f0cf84',None,.4,metal=.5)
            for x in (-.40,-.34,.34,.40): sheet(gd,lambda u,v,x=x:(x*w+(u-.5)*.016,h/2+math.sin((v-.5)*math.pi)*h/2*.99,zs-.010+math.cos((v-.5)*math.pi)*.047),1,10,vary=0)
            if k in (0,3): box(gd,.30,.018,.01,(0,h/2+.02,zs+.034),r=0); box(gd,.20,.014,.01,(0,h/2-.02,zs+.034),r=0)
            [box(mat('#e4d5b4',None,.9),.004,.008,d-.1,(sx*(w/2-.033),h*(.3+.13*i),0),r=0) for i in range(4) for sx in (-1,1)]
        y+=h
    BOOKTOP[0]=y
    ld=mat('#c4824a','wood',.65); a=Vector((.47,.05,.80)); b=Vector((.33,1.02,.485)); d=(b-a); side=Vector((1,0,0))*.095
    for s in (-1,1): rod_box(ld,a+side*s,b+side*s+d*.06,.034,.034)
    for i in range(8): p=a+d*((i+.6)/8); rod(ld,p-side*1.05,p+side*1.05,.015,7)
def boat_real():
    wt=mat('#2fb4cf',None,.55,coat=.12); disc(wt,.93,0,.06,vary=0)
    for r in (.72,.80): ring(mat('#9fe6ec',None,.1,coat=.8),r,.007,(0,.061,.05),(HP,0,0),(1,.72,1),u=64,v=5,vary=0)
    pa=mat('#fffdf6',None,.85); in_=mat('#ffe6b8',None,.9,glow=.35); 
    with at((0,-.03,-.02),(0,-.42,.03),1.30):
        def poly(m,P,t=.012):
            bm=bmesh.new(); V=[Vector(p) for p in P]; n=(V[1]-V[0]).cross(V[2]-V[0]).normalized()*t; A=[bm.verts.new(v) for v in V]; B=[bm.verts.new(v-n) for v in V]; k=len(V); [(bm.faces.new((A[0],A[i],A[i+1])),bm.faces.new((B[0],B[i+1],B[i]))) for i in range(1,k-1)]; [bm.faces.new((A[i],B[i],B[(i+1)%k],A[(i+1)%k])) for i in range(k)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); pour(bm,m,smooth=False,vary=0)
        for s in (-1,1):
            z=s*.30; poly(pa,[(-.40,0,0),(0,0,s*.10),(0,.36,z),(-.72,.50,0)]); poly(pa,[(.40,0,0),(0,0,s*.10),(0,.36,z),(.72,.50,0)])
            # the fold turned down along the rim
            poly(pa,[(-.72,.503,s*.004),(0,.363,z*1.03),(0,.27,z*1.0),(-.62,.41,s*.045)],.008); poly(pa,[(.72,.503,s*.004),(0,.363,z*1.03),(0,.27,z*1.0),(.62,.41,s*.045)],.008)
        poly(in_,[(-.50,.25,0),(0,.16,.165),(.50,.25,0),(0,.16,-.165)])
        poly(pa,[(-.33,.22,0),(.33,.22,0),(0,.92,0)],.016); poly(mat('#efe6d2',None,.9),[(-.012,.22,.004),(.012,.22,.004),(0,.92,.004)],.004)
        for x,z in ((-.20,.07),): cyl(mat('#f6e3b4',None,.6),.042,.046,.10,(x,.26,z),seg=18); flame(x,.31,z,.034,.13,[(0,'#fff6c8'),(.5,'#ffd45c'),(1,'#ff9a3a')],.2,5)
    lp=mat('#5fae5f',None,.5,coat=.3)
    for x,z,r,a0 in ((.60,.52,.17,.4),(.80,.28,.10,2.2),(-.62,.56,.14,3.6),(-.36,.76,.10,5.)):
        plate(lp,[(0,0)]+[(math.cos(a0+.25+t*(TAU-.5))*r,math.sin(a0+.25+t*(TAU-.5))*r) for t in [i/22 for i in range(23)]],.012,(x,.068,z),(-HP,0,0),vary=.1)
    with at((.60,.075,.50)):
        for k,(n,l,t) in enumerate(((8,.115,.35),(6,.095,.9),(4,.07,1.6))):
            for i in range(n): a=(i+.5*k)/n*TAU; leaf(mat(('#ffd3e2','#ffe6ee','#fff4f7')[k],None,.6),(0,.005,0),(math.cos(a),t,math.sin(a)),l,.06,-.35,HP*0,0)
        ball(mat('#ffd25a',None,.6),.028,(0,.03,0))
    q=random.Random(1)
    for x,z,n in ((-.40,-.76,9),(.68,-.50,8),(-.12,-.82,5)):
        for i in range(n): a=q.random()*TAU; h=.42+.4*q.random(); X,Z=x+.09*(q.random()-.5)*2,z+.07*(q.random()-.5)*2; e=(X+math.cos(a)*.10,.05+h,Z+math.sin(a)*.06); tube(mat(('#5f9f58','#79b565')[i%2],None,.7),[(X,.04,Z),(X+math.cos(a)*.02,.05+h*.6,Z),e],lambda t:.013*(1-.6*t),5,3); (cyl(mat('#7a4a2c',None,.9),.026,.026,.13,(e[0],e[1],e[2]),(0,0,-math.cos(a)*.2),seg=10) if i%3==0 else None)
