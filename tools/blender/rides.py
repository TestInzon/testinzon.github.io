import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cars import *; from cars import _cyl_; import carkit as K
def surface(role,f,nu,nv,thick,stuff='paint',grp='body'): # a curved board or cloth: f(u, v) -> point
    bm=bmesh.new(); G=[[bm.verts.new(f(i/nu,j/nv)) for j in range(nv+1)] for i in range(nu+1)]
    for i in range(nu):
        for j in range(nv):
            q=[G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]]; q=list(dict.fromkeys(q))
            if len(q)>2: bm.faces.new(q)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=obj(bm,T())
    if thick: mods(o,('SOLIDIFY',dict(thickness=thick,offset=0,use_rim=True)))
    for p in o.data.polygons: p.use_smooth=True
    return paint(o,role,stuff,grp)
def motorbike():
    tank=soft('main',[K._ball(T((.30,1.05,0),(0,0,.05),(.46,.25,.29))),K._box(.5,.2,.24,.08,T((-.02,.97,0)))],fine=.022,smooth=6,tris=900)
    for s in (1,-1): seam(tank,[(.62,1.06,2*s),(.40,1.15,2*s),(.10,1.10,2*s),(.08,1.0,2*s),(.35,.98,2*s)],(0,0,-s),.018,'trim','paint',4,closed=True); 
    cyl('#dfe4ea',.06,.055,.03,(.38,1.31,0),stuff='chrome',seg=16)
    soft('#2b2f36',[K._box(.72,.13,.44,.06,T((-.36,1.05,0),(0,0,.05))),K._box(.34,.18,.40,.07,T((-.80,1.12,0),(0,0,.35)))],fine=.024,smooth=5,tris=600,stuff='cloth')
    soft('main',[K._box(.52,.24,.36,.10,T((-.86,.95,0),(0,0,.28))),K._ball(T((-1.12,1.05,0),(0,0,.4),(.20,.10,.13)))],fine=.024,smooth=5,tris=500); ball('#c3202a',(.05,.065,.12),(-1.27,1.10,0),stuff='light',u=14,v=8)
    # engine: a crankcase, two finned cylinders in a V, covers and pipes
    soft('#8b94a1',[K._box(.60,.32,.36,.10,T((.06,.52,0))),K._cyl(.17,.17,.46,T((.18,.50,0),(HP,0,0))),K._cyl(.15,.15,.46,T((-.12,.52,0),(HP,0,0)))],fine=.024,smooth=3,tris=600,stuff='metal')
    for a,x in ((-.38,.20),(.38,-.08)):
        M=T((x,.72,0),(0,0,a)); paint(K._cyl(.115,.115,.34,M,18),'#5b636f','metal')
        for i in range(5): paint(K._cyl(.165,.165,.022,M @ T((0,-.12+i*.06,0)),18),'#aab2bd','metal')
        paint(K._box(.26,.07,.24,.03,M @ T((0,.19,0)),2),'#dfe4ea','chrome')
    for s in (1,-1):
        cyl('#dfe4ea',.12,.12,.03,(.18,.50,.235*s),(HP,0,0),'chrome',20); cyl('dark',.10,.10,.03,(-.13,.52,.235*s),(HP,0,0),'paint',18)
        # fork, dampers, swinging arm, frame
        rod('#dfe4ea',(.66,1.30,.17*s),(1.02,.68,.17*s),.042,'chrome',12); rod('#3a4048',(.95,.80,.17*s),(1.14,.47,.17*s),.058,'metal',12); ball('#3a4048',.065,(1.13,.48,.17*s),stuff='metal',u=12,v=8)
        rod('#3a4048',(-.18,.56,.19*s),(-1.06,.48,.20*s),.042,'metal',8); tube('dark',[(.58,1.18,.10*s),(.36,.62,.17*s),(.16,.33,.17*s),(-.24,.36,.17*s),(-.42,.72,.17*s),(-.62,1.0,.15*s)],.034,'paint',8,4)
        a,b=Vector((-.62,1.0,.24*s)),Vector((-.92,.54,.24*s)); rod('#dfe4ea',a,b,.026,'chrome',8); tube('main',[a.lerp(b,.12+.7*i/36)+Vector((.055*math.cos(i/36*2*math.pi*5),0,.055*math.sin(i/36*2*math.pi*5))) for i in range(37)],.014,'paint',5,1)
        # bars, grips, levers, mirrors, pegs
        tube('#dfe4ea',[(.63,1.36,0),(.62,1.42,.16*s),(.54,1.47,.34*s),(.45,1.47,.55*s)],.030,'chrome',10,4); rod('#23262c',(.51,1.472,.40*s),(.445,1.47,.575*s),.046,'rubber',12); ball('trim',.036,(.44,1.47,.59*s),stuff='paint',u=10,v=8); rod('#c9ced6',(.56,1.47,.36*s),(.53,1.45,.53*s),.012,'chrome',6)
        tube('#2b2f36',[(.54,1.47,.32*s),(.58,1.58,.35*s),(.56,1.66,.40*s)],.014,'plastic',6,4); ball('main',(.035,.065,.095),(.56,1.68,.42*s),stuff='paint',u=14,v=8); cyl('#dfeaf4',.055,.055,.01,(.522,1.68,.42*s),(0,0,HP),'chrome',14,0)
        rod('#c9ced6',(.10,.36,.18*s),(.10,.36,.34*s),.024,'chrome'); rod('#23262c',(.10,.36,.24*s),(.10,.36,.36*s),.036,'rubber')
    s=1; tube('#dfe4ea',[(.26,.78,.10),(.44,.62,.24),(.30,.40,.28),(-.2,.33,.30),(-.55,.33,.32)],.048,'chrome',12,5); tube('#dfe4ea',[(-.52,.33,.32),(-.7,.335,.325),(-1.0,.36,.33),(-1.26,.40,.335)],lambda t:.06+.035*math.sin(min(1,t*1.6)*HP),'chrome',14,4); cyl('#14171c',.075,.075,.02,(-1.262,.40,.335),(0,0,HP),'rubber',16,0)
    tube('#4a515b',[(-.13,.52,-.27),(-.6,.60,-.27),(-1.06,.60,-.27)],.022,'metal',6,3); tube('#4a515b',[(-.13,.44,-.27),(-.6,.38,-.27),(-1.06,.36,-.27)],.022,'metal',6,3)
    ball('main',(.17,.17,.17),(.80,1.20,0),u=22,v=14); cyl('#8d949e',.15,.15,.02,(.915,1.20,0),(0,0,HP),'chrome',22,0); ring('#dfe4ea',.155,.024,(.92,1.20,0),(0,HP,0),stuff='chrome',u=26,v=8); ball('#fff6c8',(.055,.145,.145),(.92,1.20,0),stuff='light',u=20,v=10)
    surface('#cfe6f5',lambda u,v:(.80-.24*v**.8+.02*math.cos((u-.5)*3),1.36+.32*v,(u-.5)*.46*(1-.35*v**2)-(0)),10,5,.012,'glass',grp='glass')
    paint(fender(1.12,.48,0,.30,.045,.35,2.35),'main'); paint(fender(-1.06,.48,0,.32,.045,.75,2.6),'main')
    for s in (1,-1): rod('#c9ced6',(1.12,.48,.165*s),(1.12+.55*math.cos(.9),.48+.55*math.sin(.9),.14*s),.012,'chrome',6); rod('#c9ced6',(1.12,.48,.165*s),(1.12+.55*math.cos(2.0),.48+.55*math.sin(2.0),.14*s),.012,'chrome',6)
    wheelset(.48,'wf',w=.23); wheelset(.48,'wr',w=.27); return dict(at=dict(wf=[(1.12,.48,0)],wr=[(-1.06,.48,0)]))
def glider():
    S=1.10; lead=lambda z:.34-1.12*(abs(z)/S)**1.08; trail=lambda z:-1.42+.26*abs(z)/S-.10*math.cos(z/S*math.pi*5)
    def at(u,v): z=-S+2*S*u; k=abs(z)/S; x=lead(z)+(trail(z)-lead(z))*v; return (x,.05+.20*k+.15*math.sin(math.pi*min(1,v*1.25+.06))*(1-.55*k)-.05*v-.022*abs(math.sin(u*10*math.pi))**2*0+.018*math.sin(u*10*math.pi)**2*math.sin(math.pi*v),z)
    band=lambda k:'main' if k<.20 else 'trim' if k<.42 else 'main' if k<.74 else 'dark'
    for i in range(20): surface(band(abs((i+.5)/10-1)),lambda u,v,i=i:at((i+u)/20,v),3,10,.012,'cloth','wing')
    for i in range(1,20): tube('#ffffff',[Vector(at(i/20,v))+Vector((0,.012,0)) for v in (0.02,.2,.4,.6,.8,.98)],.006,'cloth',4,2,grp='wing')
    for s in (1,-1): tube('#ffffff',[at(.5+s*t*.5,.0) for t in (0,.12,.25,.4,.55,.7,.85,1)],.036,'paint',10,2,grp='wing'); tube('#c9ced6',[(-.28,.03,0),(-.36,.10,s*.38),(-.42,.17,s*.74)],.022,'metal',8,3,grp='wing'); ball('dark',.045,at(.5+s*.5,0),stuff='paint',u=12,v=8,grp='wing')
    rod('#c9ced6',(.46,.03,0),(-1.62,.01,0),.030,'metal',12,grp='wing'); ball('dark',(.075,.06,.06),(.48,.03,0),u=14,v=10,grp='wing'); ball('dark',.04,(-1.63,.01,0),u=10,v=8,grp='wing'); rod('#c9ced6',(-.42,.05,0),(-.42,.52,0),.020,'metal',grp='wing'); ball('dark',.035,(-.42,.53,0),u=10,v=8,grp='wing')
    for p in ((.44,.05,0),(-1.58,.04,0),at(.03,.5),at(.97,.5)): rod('#6b7480',(-.42,.52,0),p,.006,'metal',5,grp='wing')
    for s in (1,-1): rod('#c9ced6',(-1.13,1.98,s*.63),(.22,.22,s*.64),.030,'metal',12); ball('dark',.05,(-1.13,1.98,s*.63),u=12,v=8); rod('#23262c',(.22,.22,s*.29),(.22,.22,s*.55),.052,'rubber',14); [ring('#3a4048',.052,.008,(.22,.22,s*(.32+.05*i)),stuff='rubber',u=14,v=5) for i in range(5)]; ball('#5b636f',.05,(.22,.22,s*.64),stuff='metal',u=12,v=8)
    tube('#23262c',[(.22,.22,-.64),(.25,.215,-.3),(.25,.215,0),(.25,.215,.3),(.22,.22,.64)],.036,'metal',12,3); return {}
def skateboard():
    y=lambda x:.36+.26*min(1,max(0,(abs(x)-.78)/.5))**1.6; hw=lambda x:.36*math.sqrt(max(0,1-max(0,(abs(x)-.8)/.5)**2.2))
    dish=lambda x,z,h:.035*(z/.36)**2*(1-min(1,max(0,(abs(x)-.7)/.4)))
    def deck(d,k=1.,e=0):
        def f(u,v): x=(1.3+e)*(math.cos(math.pi*u)*.35+(1-2*u)*.65); h=max(1e-3,hw(x)*k); z=-h+2*h*v; return (x,y(x)+d+dish(x,z,h),z)
        return f
    surface('#23262c',deck(.034,.965,-.02),40,8,.012,'rubber'); surface('trim',deck(.012),40,8,.034,'wood'); surface('main',deck(-.018),40,8,.030,'paint')
    for s in (1,-1): seam(PARTS[-1],[(-.55,-1,.20*s),(0,-1,.03*s),(.55,-1,.20*s)],(0,1,0),.02,'trim','paint',6,lift=-.012)
    for x in (.62,.82,-.62,-.82):
        for z in (.10,-.10): cyl('#dfe4ea',.018,.018,.012,(x,.417,z),stuff='chrome',seg=8,bev=0)
    for x in (.72,-.72):
        k=1 if x>0 else -1; box('#c9ced6',.30,.03,.26,.012,(x,.325,0),stuff='metal'); soft('#aab2bd',[K._box(.10,.12,.16,.03,T((x,.27,0),(0,0,.5*k))),K._cyl(.045,.045,.44,T((x,.19,0),(HP,0,0))),K._ball(T((x,.20,0),(0,0,0),(.07,.06,.13)))],fine=.014,smooth=3,tris=420,stuff='metal')
        ring('main',.04,.022,(x-.05*k,.275,0),(HP,.0,.5*k),stuff='plastic',u=14,v=7); rod('#dfe4ea',(x,.15,-.42),(x,.15,.42),.016,'chrome',8)
        rod('#aab2bd',(x,.19,-.2),(x,.15,-.24),.03,'metal'); rod('#aab2bd',(x,.19,.2),(x,.15,.24),.03,'metal')
    g=dict(grp='wf'); r=.15; bm=bmesh.new(); prof=[(.05,-.075),(.115,-.085),(.142,-.070),(.15,-.04),(.15,.04),(.142,.070),(.115,.085),(.05,.075)]; n=26; V=[[bm.verts.new((q*math.cos(2*math.pi*i/n),q*math.sin(2*math.pi*i/n),z)) for q,z in prof] for i in range(n)]
    for i in range(n):
        for j in range(7): bm.faces.new((V[i][j],V[i-1][j],V[i-1][j+1],V[i][j+1]))
    bmesh.ops.reverse_faces(bm,faces=bm.faces) if sum(f.normal.dot(Vector((f.calc_center_median().x,f.calc_center_median().y,0))) for f in bm.faces if (f.normal_update() or True) and abs(f.normal.z)<.3)<0 else None
    paint(obj(bm,T()),'main','plastic',**g)
    for s in (1,-1):
        cyl('#dfe4ea',.062,.062,.02,(0,0,s*.070),(HP,0,0),'chrome',18,0,**g); cyl('#5b636f',.028,.024,.03,(0,0,s*.086),(HP,0,0),'metal',8,0,**g)
        for i in range(4): a=i/4*2*math.pi; ball('trim',(.016,.016,.006),(.095*math.cos(a),.095*math.sin(a),s*.082),stuff='paint',u=8,v=6,**g)
    return dict(at=dict(wf=[(x,.15,.33*s) for x in (.72,-.72) for s in (1,-1)]))
def hoverboard():
    hw=lambda x:.46*max(0,1-(abs(x)/1.36)**3.2)**.5; y=lambda x:.02+.16*min(1,max(0,(abs(x)-.75)/.6))**1.7
    def rim(u,v): # the whole board as one closed skin: round section, thin edge
        x=1.36*math.cos(math.pi*u); h=max(.002,hw(x)); a=2*math.pi*v; c,s=math.cos(a),math.sin(a); z=h*math.copysign(abs(c)**.75,c); t=.085 if s>0 else .135; return (x,y(x)-.01+t*math.copysign(abs(s)**.8,s)*min(1,h/.16),z)
    b=surface('main',rim,44,24,0); o=b
    c=soft('dark',[K._ball(T((0,-.10,0),(0,0,0),(1.05,.075,.30)))],fine=.03,smooth=2,tris=500)
    for s in (1,-1): seam(b,[(1.33,.14,.6*s),(1.27,.11,.6*s),(1.18,.09,.8*s),(1.0,.07,1*s),(.5,.03,1*s),(0,.03,1*s),(-.5,.03,1*s),(-1.0,.07,1*s),(-1.18,.09,.8*s),(-1.27,.11,.6*s),(-1.33,.14,.6*s)],(0,0,-s),.030,'trim','paint',6,lift=-.012)
    for x in (.62,-.62): # rubber pads for the feet, ribbed
        surface('#23262c',lambda u,v,x=x:(x+.30*(2*u-1),y(x+.30*(2*u-1))+.082-.012*abs(2*v-1)**4,(.30)*(2*v-1)*(1-.25*abs(2*u-1)**4)),10,6,.016,'rubber')
        for i in range(5): X=x-.2+.1*i; rod('#3a4048',(X,y(X)+.093,-.22),(X,y(X)+.093,.22),.010,'rubber',5)
    for z in (0,): tube('trim',[(X,y(X)+.076,z) for X in (.28,.14,0,-.14,-.28)],.028,'paint',8,3,flat=.4); ball('#8fe6ff',(.07,.02,.07),(0,.102,0),stuff='light',u=16,v=8)
    for x in (.78,-.78):
        cyl('#5b636f',.24,.30,.15,(x,-.15,0),stuff='metal',seg=26,bev=.01); ring('main',.275,.045,(x,-.20,0),(HP,0,0),stuff='paint',u=28,v=9); ring('#dfe4ea',.21,.016,(x,-.225,0),(HP,0,0),stuff='chrome',u=24,v=6); ball('#8fe6ff',(.15,.03,.15),(x,-.225,0),stuff='light',u=18,v=8)
        for i in range(8): a=i/8*2*math.pi; rod('#3a4048',(x+.06*math.cos(a),-.225,.06*math.sin(a)),(x+.2*math.cos(a),-.225,.2*math.sin(a)),.012,'metal',5)
    ball('#fff3c4',(.03,.03,.13),(1.335,.16,0),stuff='light',u=14,v=8); ball('#c3202a',(.03,.03,.13),(-1.335,.16,0),stuff='light',u=14,v=8); return {}
RIDES=dict(motorbike=motorbike,glider=glider,skateboard=skateboard,hoverboard=hoverboard)
if __name__=='__main__':
    for n in sys.argv[1:]:
        reset(); s=RIDES[n](); print(n,tris()); 
        for o in list(PARTS):
            if o['grp']=='body': continue
            if o['grp']=='wing': o.matrix_world=C @ Matrix.Translation((-.66,1.78,0)) @ Matrix.Rotation(.20,4,'Z') @ Matrix.Diagonal((1.12,1.1,1,1)) @ C.inverted(); continue
            for p in s['at'][o['grp']]: c=o.copy(); bpy.context.collection.objects.link(c); c.matrix_world=C @ Matrix.Translation(p) @ C.inverted(); PARTS.append(c)
            o.hide_render=True
        for k,az,el in (('a',38,17),('b',148,17 if n!='hoverboard' else -12)): shot(f'/tmp/{n}_{k}.png',az,el,620,w=3.6 if n!='glider' else 4.4,at=(0,.8 if n!='skateboard' and n!='hoverboard' else .3,0),pal=dict(main='#c8552b',dark='#7a3218',trim='#f2c230'),samples=16)
