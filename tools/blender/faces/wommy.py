"""Wommy, fitted to the original face picture and sheet."""
from kit import *
import kit
FUR=.062
HW=[(332,0),(334,.45),(338,.72),(346,1.08),(360,1.46),(380,1.80),(400,2.03),(420,2.19),(440,2.32),(480,2.50),(520,2.66),(560,2.79),(580,2.86),(600,2.93),(620,2.99),(640,3.00),(660,2.98),(680,2.93),(700,2.85),(720,2.74),(740,2.58),(760,2.36),(780,2.04),(794,1.72),(808,1.15),(815,.6),(818,0)]
FD=[(332,0),(334,.5),(338,.8),(346,1.15),(370,1.62),(410,2.02),(457,2.24),(503,2.36),(560,2.45),(620,2.52),(680,2.62),(704,2.62),(730,2.5),(757,2.24),(784,1.95),(802,1.5),(812,.9),(818,0)]
BD=[(332,0),(334,.5),(338,.75),(346,1.02),(370,1.36),(390,1.58),(436,1.94),(503,2.24),(570,2.40),(610,2.44),(670,2.35),(717,2.14),(750,1.87),(784,1.44),(802,.9),(812,.5),(818,0)]
def headF():
    py=sorted({a for t in (HW,FD,BD) for a,_ in t}); g=lambda t:np.maximum(tab(t,py)-FUR,0)
    return Tube(py,g(HW),g(FD),g(BD),cx=-.06,nf=lambda z:1.85+.25*ss(Z(620),Z(720),z),nb=2.15)
MID=.035    # middle of nose and mouth
smile=np.array([(425.8,639.5),(432,647),(440,654),(456.7,663.3),(477,668),(498,666.8),(516.5,664.5),(533,666.8),(552.6,668.3),(567.8,664.6),(585.2,654.8),(596,646),(602.2,639.5)],float)
ENDS=[(X(425.8),Z(639.5),-.8,.25),(X(602.2),Z(639.5),.8,.25)]
SM=np.stack([X(smile[:,0]),Z(smile[:,1])],1)
def head(n=220,mouth='smile'):
    D,Fc=cubesphere(n); V=march(D,np.array([-.06,0,float(Z(600))]),headF()); V=smooth(V,Fc,140)
    x,y,z=V.T; fr=ss(-.3,-1.2,y)
    # muzzle, two soft lip puffs, chin
    m=.40*np.exp(-(((x-MID)/1.0)**2+((z-Z(640))/.40)**2)**1.15)
    for s in (-1,1): m+=.10*np.exp(-(((x-MID-s*.42)/.36)**2+((z-Z(645))/.20)**2))
    # brow bone and cheeks
    for s in (-1,1): m+=.10*np.exp(-(((x-s*1.95)/.6)**2+((z-Z(652))/.42)**2))
    if mouth=='smile':
        L=fine(SM); from scipy.spatial import cKDTree
        d,i=cKDTree(L).query(np.stack([x,z],1)); below=(z<L[i,1])
        ends=ss(.93,.70,np.abs(x-MID))
        m-=.05*np.exp(-(d/.03)**2); dp,_,sw=dimples(x,z,ENDS); m-=.13*dp; m+=.05*sw
        m-=below*ends*.13*np.exp(-(d/.30)**2)
        ph=np.abs(x-MID); m-=.05*np.exp(-(ph/.022)**2)*ss(Z(669),Z(664),z)*ss(Z(630),Z(640),z)
    V[:,1]-=m*fr
    return V,Fc
def bodyF():
    py=[740,760,790,806,830,880,940,1000,1060,1120,1180,1200]
    return Tube(py,[0,1.35,2.12,2.33,2.47,2.52,2.46,2.42,2.40,2.4,2.2,0],[0,.6,1.15,1.40,1.7,2.12,2.42,2.60,2.72,2.76,2.6,0],[0,1.0,1.5,1.6,1.75,1.9,2.0,2.06,2.1,2.1,2.0,0],cx=-.05,nf=2,nb=2)
def body(n=200):
    """trunk and arms as one, with a soft crease where they meet"""
    D,F=cubesphere(n); t=bodyF(); a,b=armF(1)[0],armF(-1)[0]
    def U(p,k=.10):
        x=np.clip(t(p)*1.6,-3,3); y=np.minimum(a(p),b(p)); h=np.clip(.5+.5*(y-x)/k,0,1); return y*(1-h)+x*h-k*h*(1-h)
    V=march(D,np.array([-.05,0,float(Z(960))]),U); V=smooth(V,F,35); return smooth(fitx(V,edges(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ref/wommy.png'),796,1024),.075),F,12),F
def armF(s):
    k=np.linspace(0,1,28); py=np.interp(k,[0,.3,.6,1],[905,950,1005,1090]); c=np.c_[s*P([905,950,1005,1090],[1.95,2.24,2.50,2.70])(py)-.05,-.02-.25*k,Z(py)]; R=P([905,950,1005,1090],[.99,.90,.78,.62])(py)
    def F(p):
        o=np.full(len(p),9.)
        for q,r in zip(c,R): o=np.minimum(o,np.linalg.norm((p-q)/np.array([1,1.06,1]),axis=1)-r)
        return o
    return F,c.mean(0)
def arm(s,n=110):
    F,c=armF(s); D,Fc=cubesphere(n); return smooth(march(D,c,F),Fc,8),Fc
# ears: a cup turned outward and forward
def ear(s,n=110):
    D,F=cubesphere(n); th=np.arccos(np.clip(D[:,2],-1,1)); ph=np.arctan2(D[:,1],D[:,0])   # local: z = where the cup opens
    t=th/np.pi       # 0 = middle of the bowl, 1 = middle of the back
    k=np.array([0,.10,.22,.32,.40,.47,.55,.65,.78,.90,1.]); r=np.array([0,.20,.42,.58,.70,.80,.86,.84,.66,.35,0]); h=np.array([-.16,-.14,-.05,.10,.21,.23,.13,-.08,-.33,-.45,-.48])
    R=P(k,r)(t); H=P(k,h)(t)
    lat=np.cos(ph); up=np.sin(ph)
    # rim folds over more on the side of the head's middle and the top
    fold=np.exp(-((t-.40)/.13)**2); toward=ss(-.2,1,lat*.85+up*.55)
    R=R-fold*toward*.27; H=H+fold*toward*.12
    L=np.stack([R*lat*1.0,R*up*.98,H],1); L=smooth(L,F,4)
    a=np.radians(43); fwd=np.array([s*np.sin(a),-np.cos(a),.10]); fwd/=np.linalg.norm(fwd)
    e1=np.cross([0,0,1],fwd); e1/=np.linalg.norm(e1); e1=e1*(1 if e1[0]*s<0 else -1)   # points to the head's middle
    e2=np.cross(fwd,e1); e2=e2 if e2[2]>0 else -e2
    c=np.array([X(334)*1. if s<0 else X(684),.62,Z(366)])
    if np.dot(np.cross(e1,e2),fwd)<0: F=F[:,::-1]
    V=c+L[:,:1]*e1+L[:,1:2]*e2+L[:,2:]*fwd
    return V,F,t,L
def nose(n=110):
    D,F=cubesphere(n); c=np.array([X(515.5),-2.72,Z(588)])
    x,y,z=D.T; zz=z
    w=.70*(1-.08*ss(.1,-1,zz)); V=np.stack([np.sign(x)*np.abs(x)**(.92-.30*ss(0,-.7,zz))*w, y*.62, z*np.where(z>0,.54,.56)],1)
    V[:,2]-=.05*np.exp(-(V[:,0]/.25)**2)*ss(-.2,-1,z); V[:,1]-=.06*ss(-.3,.6,z)*ss(0,-1,y)
    V=smooth(V,F,3); N=normals(V,F); dark=np.zeros(len(V))
    if np.sum(N*V)<0: N=-N
    for s in (-1,1):
        # a comma: steep on its upper inner edge, running out softly below and outside
        a=V[:,0]-s*.385; b=V[:,2]+.335; ca,sa=np.cos(.95),np.sin(.95); al=(-s*a)*ca-b*sa; ac=(-s*a)*sa+b*ca
        e=np.hypot(al/.135,(ac)/.070); h=ss(1.15,.55,e)*(y<.25); V-=N*(.15*h)[:,None]; dark=np.maximum(dark,ss(1.1,.5,e)*(y<.25))
    V=V @ np.array([[1,0,0],[0,np.cos(.12),-np.sin(.12)],[0,np.sin(.12),np.cos(.12)]])
    return V+c,F,dark
C=dict(fur='CB8A62',furtop='D79D78',tan='F9CFA9',belly='FAD4AF',blush='FFBDB1',ear='F49A8C',earfur='D08C64',nose='6E4236',brow='6A3E30')
# measured on the original face picture, in units from the middle; mirrored for the other eye
_l=dict(ox=300,oy=480,k=4.6); _r=dict(ox=595,oy=480,k=4.6)
E.update(L=dict(
    lid=px([(42,350),(52,290),(75,235),(110,180),(160,125),(215,85),(275,62),(325,58),(380,68),(430,90),(475,125),(515,175),(545,225),(563,280),(574,340),(572,400),(555,460),(525,515),(480,558),(420,583),(350,592),(280,586),(210,569),(150,550),(105,533),(74,493),(52,430)],**_l),
    white=px([(65,400),(72,345),(92,290),(125,235),(170,180),(225,138),(290,113),(340,112),(395,125),(445,148),(490,180),(525,220),(553,268),(574,335),(573,400),(556,460),(526,515),(481,558),(420,584),(350,594),(280,588),(210,571),(150,552),(103,535),(80,490),(67,440)],**_l),
    iris=pxe(390,378,183,206,**_l),pupil=pxe(424,384,154,153,**_l),spark=pxe(438,297,57,57,**_l)),
  R=dict(
    lid=px([(550,330),(540,270),(510,205),(465,150),(410,100),(340,68),(265,58),(205,68),(150,100),(105,150),(72,205),(55,260),(48,330),(55,410),(80,480),(120,540),(175,580),(245,595),(330,589),(400,574),(470,553),(507,528),(532,480),(546,410)],**_r),
    white=px([(530,400),(522,330),(500,270),(460,210),(410,160),(350,128),(280,115),(215,125),(160,145),(115,178),(76,225),(54,275),(47,335),(54,410),(79,480),(119,541),(175,582),(245,597),(330,591),(400,576),(468,556),(500,528),(520,480)],**_r),
    iris=pxe(219,383,176,208,**_r),pupil=pxe(196,392,138,152,**_r),spark=pxe(172,297,57,57,**_r)))
def head_colour(p,n=None,pal=None):
    c={k:lin(v) for k,v in {**C,**(pal or {})}.items()}
    x,y,z=p.T; x=x-MID; fr=ss(.2,-.9,y)
    nz=field(p,2.2,5)*.05
    # light lower face: under the eyes, around the nose, down to the jaw
    q=np.hypot(x/2.15,(z-Z(722))/1.32)+nz; t=ss(1.22,.55,q)
    q2=np.hypot(x/1.2,(z-Z(612))/.74)+nz; t=np.maximum(t,ss(1.15,.6,q2)*.95); t*=fr
    base=c['fur']*(1-ss(Z(520),Z(350),z))[:,None]+(c['fur']*.45+c['furtop']*.55)*ss(Z(520),Z(350),z)[:,None]
    o=base*(1-t[:,None])+c['tan']*t[:,None]
    for s in (-1,1):
        b=np.hypot((p[:,0]-(X(306) if s<0 else X(716)))/.50,(z-Z(638))/.415)+nz*.6; w=ss(1.2,.62,b)*fr*.92; o=o*(1-w[:,None])+c['blush']*w[:,None]
    dk=dimples(p[:,0],z,ENDS)[1]*fr; o=o*(1-.42*dk)[:,None]
    for s in (-1,1): e=eyeq(p,s); o=o*(1-.22*ss(1.30,1.0,e)*ss(-.6,-.2,z))[:,None]      # a soft shade above the lids
    o=o*(1-.34*ss(Z(765),Z(812),z))[:,None]                                            # under the chin
    return o
def head_comb(p,n):
    o=np.array([MID,-2.75,Z(560)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True)
    b=ss(-.6,1.6,p[:,1])[:,None]; v=v*(1-b)+b*(np.array([0,.0,-1.])+.55*(p-np.array([0,1.2,1.7]))/2)
    low=ss(Z(640),Z(740),p[:,2])[:,None]; v=v+low*np.array([0,0,-.5])
    for s in (-1,1):
        e=eyeq(p,s); v+=((p-eyec(s))/1.0)*(ss(1.5,1.0,e)*2.2)[:,None]
    v+=(p-np.array([MID,-2.8,Z(590)]))*(ss(.95,.6,np.hypot((p[:,0]-MID),(p[:,2]-Z(590))))*(p[:,1]<0)*2)[:,None]
    return v
_SM=cKDTree(fine(SM))
def head_len(p):
    x,y,z=p.T; L=.175+.05*ss(-1.6,1.2,y)
    face=np.exp(-(((x-MID)/1.15)**2+((z-Z(625))/.7)**2))*(y<0); L=L*(1-.74*face); L=L*(1-.5*np.exp(-(((x-MID)/.75)**2+((z-Z(645))/.3)**2))*(y<0)); L=L*np.where(y<-1,.35+.65*ss(.04,.22,_SM.query(p[:,[0,2]])[0]),1)
    for s in (-1,1): L*=1-.40*ss(1.6,1.05,eyeq(p,s)); b=np.hypot((x-(X(306) if s<0 else X(716)))/.5,(z-Z(638))/.41); L*=1-.35*ss(1.2,.8,b)*(y<0)
    return L
def leaf(col=None):
    base=np.array([1.80,.18,Z(402)]); d=np.array([1.13,1.17,.70]); Ln=np.linalg.norm(d); d/=Ln; nn=np.array([.70,-.70,.25]); nn-=d*(nn @ d); nn/=np.linalg.norm(nn); s=np.cross(d,nn)
    if s[2]<0: s=-s
    a,b=90,48; t=np.linspace(0,1,a); q=np.linspace(-1,1,b); T,Q=np.meshgrid(t,q,indexing='ij')
    W=.48*np.sin(np.pi*T**.80)**.80*(1-.25*T); W=np.where(T>.93,W*np.clip((1-T)/.07,0,1)**.5,W)
    side=np.abs(Q); vein=np.exp(-(Q*W/.018)**2); ph=(T-side*W*.55/Ln*1.6)*7.5; sv=np.exp(-((ph-np.round(ph))/.09)**2)*(side>.04)*ss(1,.75,side)*(T>.08)*(T<.92)
    H=-.10*(1-side)**1.4*(W/.5)+.10*np.sin(T*np.pi)+.10*T**2-.007*sv-.025*vein+.008*np.sin(ph*np.pi)**2*side*(W/.5)
    V=base+(T*Ln)[...,None]*d+(Q*W)[...,None]*s+H[...,None]*nn; V=V.reshape(-1,3); I=np.arange(a*b).reshape(a,b); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)
    m=mat_plain('leaf','',rough=.5,spec=.3,coat=0,bump=.12,scale=30,attrn='Col'); o=mesh('leaf',V,F,m)
    c=lin(col)*(.80+.25*T)[...,None] if col else lin('6FA81A')*(1-T)[...,None]+lin('8CC42A')*T[...,None]; c=c*(1-.35*np.maximum(vein,.6*sv))[...,None]; vcol(o,'Col',c.reshape(-1,3))
    md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.03
    t=np.linspace(0,1,12)[:,None]; L=base+(t-.02)*-d*.28+np.array([0,-.02,0]); tubeline('stem',L,np.full(12,.028),m2:=mat_plain('stem',col or '7FB02A'),res=8)
CAP=(-.0,-.25,1.60)
def gumcap(col='6E9350'):
    m=mat_plain('cap',col,rough=.55,spec=.35,bump=.22,scale=9)
    h=np.linspace(0,np.pi/2,40); dome=np.c_[.955*np.cos(h)**.80,.12+1.17*np.sin(h)**.95]
    a=np.linspace(-1.9,np.pi*.62,22); brim=np.c_[.955+.085*np.cos(a),.03+.095*np.sin(a)]
    inn=np.c_[[.55,.86,.90],[.20,.10,.02]]
    prof=np.r_[inn,brim,dome[2:]]; prof[-1,0]=1e-4
    t=(math.radians(7),math.radians(3),0); o=revolve('cap',smoothline(prof,2),m,at=CAP,rot=t,scale=(1.05,1.05,1.0))
    s=np.linspace(0,1,24); r=.145-.035*np.sin(s*np.pi)+.03*s**3; r=np.where(s>.9,r*np.sqrt(np.clip(1-((s-.9)/.1)**2,0,1)),r); r=r+.09*np.exp(-s/.06)
    z=1.22+s*.44; q=np.c_[r,z]; q[-1,0]=1e-4; revolve('capstem',q,m,k=40,at=CAP,rot=(t[0],t[1]+.05,0))
BK,BZ=.34,.58
def banddist(p): return (p[:,2]-(BZ-BK*p[:,1]))/math.sqrt(1+BK*BK)
def lamp(HV,HF,col='17A8A2'):
    b=BVHTree.FromPolygons(HV.tolist(),HF.tolist()); n=260; c=Vector((-.06,-.1,BZ+BK*.1)); P_=[];N_=[]
    for a in np.linspace(0,2*np.pi,n,endpoint=False):
        d=Vector((math.sin(a),-math.cos(a),BK*math.cos(a))).normalized(); h,nn,_,_=b.ray_cast(c+d*6,-d); P_.append(h); N_.append(nn)
    P_=np.array(P_); N_=np.array(N_); ker=lambda v:sum(np.roll(v,k,0) for k in range(-4,5))/9
    P_=ker(P_); N_=ker(N_); N_/=np.linalg.norm(N_,axis=1,keepdims=True); T=np.roll(P_,-1,0)-np.roll(P_,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True); W=np.cross(N_,T); W/=np.linalg.norm(W,axis=1,keepdims=True)
    q=np.linspace(0,2*np.pi,28,endpoint=False); u=np.sign(np.cos(q))*np.abs(np.cos(q))**.35*.185; v=np.sign(np.sin(q))*np.abs(np.sin(q))**.6*.045+.075
    V=(P_[:,None]+u[None,:,None]*W[:,None]+v[None,:,None]*N_[:,None]).reshape(-1,3); I=np.arange(n*28).reshape(n,28); J=np.roll(I,-1,0); F=np.stack([I,np.roll(I,-1,1),np.roll(J,-1,1),J],-1).reshape(-1,4)
    m=N('band'); uv=m.n('TexCoord'); w1=m.n('TexNoise',ins={'Vector':uv.outputs['Object'],'Scale':38,'Detail':2}); bp=m.n('Bump',ins={'Strength':.35,'Distance':.02,'Height':w1.outputs[0]}); m.bsdf(Base_Color=lin(col),Roughness=.8,Specular_IOR_Level=.15,Sheen_Weight=.3,Normal=bp.outputs[0])
    mesh('band',V,F,m.m)
    f=P_[0]; nn=N_[0]*.55+np.array([0,-1,0])*.6; nn/=np.linalg.norm(nn); up=np.cross(nn,[1,0,0]); up=up if up[2]>0 else -up; at=f+nn*.02+up*.10; R=np.stack([[1,0,0],up,nn],1)
    def put(V): return at+V @ R.T
    D,Q=cubesphere(28); g=np.sign(D)*np.abs(D)**.42; mesh('lampbox',put(np.c_[g[:,0]*.50,g[:,1]*.46,g[:,2]*.17+.13]),Q,mat_plain('lampbox','4A5057',rough=.45,spec=.45,bump=.1,scale=40))
    def rev(prof,mt,name,k=80):
        prof=np.array(prof,float); a=np.linspace(0,2*np.pi,k,endpoint=False); V=np.stack([np.outer(prof[:,0],np.cos(a)),np.outer(prof[:,0],np.sin(a)),np.repeat(prof[:,1:2],k,1)],-1).reshape(-1,3); I=np.arange(len(prof)*k).reshape(-1,k); mesh(name,put(V),np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4),mt)
    st=mat_plain('steel','B9BDC2',rough=.3,spec=.6); st.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.75
    a=np.linspace(-.6,np.pi+.9,26); rev(smoothline(np.c_[.345+.055*np.cos(a),.33+.085*np.sin(a)],1),st,'lampring')
    m=N('lens'); t=m.n('TexCoord'); lw=m.n('LayerWeight'); g=m.n('NewGeometry'); d=m.n('VectorMath',operation='DISTANCE'); m.set(d.inputs[0],g.outputs['Position']); m.set(d.inputs[1],tuple(at+nn*.36)); cl=m.mix(m.step(.03,.30,d.outputs['Value']),lin('FFF6C0'),lin('F2B52A')); cl=m.mix(m.math('MULTIPLY',m.step(.05,.09,m.math('PINGPONG',d.outputs['Value'],.09)),.25),cl,lin('D9951A')); m.bsdf(Base_Color=cl,Roughness=.15,Coat_Weight=.5,Emission_Color=cl,Emission_Strength=.35)
    r=np.linspace(.33,1e-4,24); rev(np.c_[r,.33+.09*np.sqrt(np.clip(1-(r/.36)**2,0,1))+.015*np.cos(r*48)*(r<.3)],m.m,'lens')
    return True
def build(eyes='own',density=1.,pal=None,wear=('leaf',)):
    clear(); sc=bpy.context.scene; mf=mat_fur(); ms=mat_skin()
    global SHAPE; HV,HF=SHAPE=head(); surf=surface(HV,HF); hc=head_colour(HV,pal=pal)
    d=cKDTree(fine(SM)).query(np.stack([HV[:,0],HV[:,2]],1))[0]; hcol=hc**np.array([1.25,1.65,1.75])*np.array([1.02,.98,.98])
    line=np.where(HV[:,1]<0,ss(.024,.004,d)*.75,0)[:,None]; hcol=hcol*(1-line)+lin('6A2F1A')*line
    o=mesh('head',HV,HF,ms); vcol(o,'Col',hcol)
    me=mat_eye(eyes)
    for s in (-1,1): eye(s,surf,me)
    # nose
    NV,NF,dark=nose(); o=mesh('nose',NV,NF,mat_plain('nose','',rough=.62,spec=.35,bump=.5,scale=44,attrn='Col')); vcol(o,'Col',lin(C['nose'])*(1-.9*dark[:,None])*(1.14-.78*ss(Z(575),Z(645),NV[:,2]))[:,None])
    # brows
    mb=mat_plain('brow',C['brow'],rough=.6,spec=.25,bump=.2,scale=40)
    for s in (-1,1):
        L=np.array([(331,456),(343,441),(362,428),(384,422),(400,425)],float); L=np.stack([X(L[:,0]),Z(L[:,1])],1); L=fine(L,40); 
        if s>0: L[:,0]*=-1
        t=np.linspace(0,1,40); y=surf(L[:,0],L[:,1]); r=.10*np.interp(t,[0,.12,.45,.86,.95,1],[.12,.42,.85,1.0,.75,.02]); 
        tubeline('brow',np.c_[L[:,0],y-.10,L[:,1]],r,mb,flat=.8,res=16)
        for k in (0,-1):
            pass
    # teeth
    mt=mat_plain('tooth','FBF3EA',rough=.22,spec=.5,coat=.4,sss=.3)
    for s in (-1,1):
        D,F=cubesphere(24); q=np.sign(D)*np.abs(D)**.55; w,h=.19,.155
        V=np.stack([MID+s*(w-.012)+q[:,0]*w*(1-.16*ss(.2,-1,q[:,2])*(q[:,0]*s>0)),-2.86+q[:,1]*.07,Z(674)+q[:,2]*h],1); y=surf(np.array([MID]),np.array([float(Z(662))]))[0]; V[:,1]+=2.86+y+.04; mesh('tooth',smooth(V,F,2),F,mt)
    L=fine(SM,90); L=np.c_[L[:,0],surf(L[:,0],L[:,1])-.030,L[:,1]]; tt=np.linspace(-1,1,90); tubeline('smile',L,.0105*np.clip(1-np.abs(tt)**4,.35,1),mat_plain('line','5A2614',rough=.8,spec=.1))
    # ears
    ears={}
    for s in (-1,1):
        V,F,t,L=ear(s); ears[s]=(V,F,t,L); q=np.hypot((L[:,0]+.10)/.50,(L[:,1]+.06)/.60); pink=ss(1.05,.85,q)*(t<.5)
        o=mesh('ear',V,F,ms); vcol(o,'Col',lin(C['ear'])*pink[:,None]+lin(C['fur'])*.8*(1-pink[:,None]))
    hf=headF(); BV,BF=body()
    def neck(p): return ((1-.46*np.exp(-np.clip(hf(p),0,9)/.08))*(1-.30*ss(Z(900),Z(800),p[:,2])*ss(1.2,1.9,np.abs(p[:,0])))*(1+.24*ss(Z(860),Z(960),p[:,2])*ss(1.8,2.6,np.abs(p[:,0]))))[:,None]
    _t=bodyF(); _a,_b=armF(1)[0],armF(-1)[0]
    def crease(p):
        d=np.minimum(_a(p),_b(p))-np.clip(_t(p)*1.6,-3,3); d=d+field(p,3,4)*.02; return 1-(.32*np.exp(-(d/.12)**2)+.14*np.exp(-(d/.34)**2))*ss(Z(790),Z(860),p[:,2])
    def belly(p,n=None):
        x,y,z=p.T; q=np.hypot(x/1.78,(z-Z(1010))/2.45)+field(p,2.5,9)*.025; t=(ss(1.06,.84,q)*(y<0))[:,None]; return (lin(C['fur'])*(1-t)+lin(C['belly'])*t)*(neck(p)*crease(p)[:,None])**np.array([1,1.12,1.2])*(1+ss(1.7,2.4,np.abs(x))[:,None]*np.array([-.02,.05,.08]))
    arms=lambda p,n=None:np.tile(lin(C['fur']),(len(p),1))
    o=mesh('body',BV,BF,ms); vcol(o,'Col',belly(BV)*.93)
    if 'leaf' in wear: leaf()
    if 'cap' in wear: gumcap()
    band=lamp(HV,HF) if 'lamp' in wear else None
    # ---- fur
    hf=headF(); 
    M=cKDTree(fine(SM))
    earc={s:ears[s][0].mean(0) for s in ears}
    def keep_head(p):
        k=np.ones(len(p),bool)
        for s in (-1,1): k&=eyeq(p,s)>1.0
        k&=~((np.hypot((p[:,0]-MID)/.62,(p[:,2]-Z(588))/.48)<1)&(p[:,1]<-1.5))
        k&=~((M.query(p[:,[0,2]])[0]<.026)&(p[:,1]<-1)); k&=~((np.abs(p[:,0]-MID)<.38)&(p[:,2]<Z(664))&(p[:,2]>Z(690))&(p[:,1]<-2))
        if 'cap' in wear: k&=~((np.hypot(p[:,0]-CAP[0],p[:,1]-CAP[1])<.98)&(p[:,2]>1.35))
        if band is not None: k&=~(np.abs(banddist(p))<.15)
        return k
    def hlen(p):
        L=head_len(p)
        if band is not None: L=L*(.45+.55*ss(.15,.42,np.abs(banddist(p))))
        return L
    n=lambda c:int(c*density)
    fur('fur_head',HV,HF,n(520000),head_comb,hlen,lambda p,q:head_colour(p,pal=pal),mf,keep_head,seed=1)
    for s in (-1,1):
        V,F,t,L=ears[s]; tr=cKDTree(V); c=earc[s]
        def e_t(p): i=tr.query(p)[1]; return t[i],L[i]
        def ek(p): tt,l=e_t(p); q=np.hypot((l[:,0]+.10)/.50,(l[:,1]+.06)/.60); return ~((q<.98)&(tt<.5))&(hf(p)>-.05)
        def ecomb(p,nn): tt,l=e_t(p); up=c-np.array([0,0,.9]); v=(p-up); inn=(tt<.40)[:,None]; return np.where(inn,-(p-c)*.4+np.array([0,0,-.6]),v+np.array([0,.25,0]))
        fur('fur_ear',V,F,n(60000),ecomb,lambda p:np.where(e_t(p)[0]<.42,.10,.15),lambda p,q:np.where((e_t(p)[0]<.46)[:,None],lin(C['earfur']),lin(C['fur'])*.5+lin(C['furtop'])*.5),mf,ek,seed=3+s)
        fur('fuzz_ear',V,F,n(26000),ecomb,lambda p:np.full(len(p),.05),lambda p,q:np.tile(lin(C['ear']),(len(p),1)),mf,lambda p:~ek(p)&(hf(p)>0),seed=9+s,rad=.006)
    down=lambda p,q:np.array([0,-.1,-1.])+np.c_[p[:,0]*.22,p[:,1]*.1,np.zeros(len(p))]
    vis=lambda p:(p[:,2]>-6.2)
    fur('fur_body',BV,BF,n(500000),down,lambda p:.25-.07*ss(1.6,2.1,np.abs(p[:,0])),belly,mf,lambda p:(hf(p)>-.03)&vis(p),seed=20)
    stage()

WEAR=dict(leaf=lambda c,col=None:leaf(col),cap=lambda c,col='6E9350':gumcap(col),lamp=lambda c,col='17A8A2':lamp(*SHAPE,col))
