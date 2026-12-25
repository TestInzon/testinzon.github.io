"""Paddy, fitted to the original face picture and sheet."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='paddy'; MIDROW=520; FUR=.055; cx=.035
HW=[(236,0),(238,.45),(246,.90),(262,1.30),(290,1.66),(320,1.93),(360,2.20),(400,2.42),(440,2.56),(480,2.67),(520,2.76),(560,2.82),(600,2.84),(630,2.79),(660,2.64),(680,2.45),(700,2.15),(715,1.80),(730,1.2),(738,.6),(742,0)]
FD=[(236,0),(238,.4),(246,.85),(270,1.4),(300,1.75),(350,2.05),(420,2.28),(500,2.36),(580,2.38),(640,2.32),(680,2.1),(710,1.7),(730,1.1),(742,0)]
BD=[(236,0),(238,.4),(246,.85),(270,1.35),(300,1.7),(350,2.05),(420,2.32),(500,2.42),(580,2.35),(640,2.1),(680,1.8),(710,1.35),(730,.8),(742,0)]
nf=2.0; nb=2.1
eyepair(517,[(384,448),(402,452),(415,462),(424,478),(429,500),(427,520),(419,538),(407,549),(393,553),(378,551),(362,543),(348,528),(340,508),(340,489),(346,471),(357,457),(370,450)],
  [(384,457),(400,461),(412,470),(420,484),(424,502),(423,520),(416,536),(406,547),(393,551),(379,549),(364,541),(351,527),(344,508),(345,491),(351,475),(361,464),(372,458)],
  (395,509.5,32.5,43),(397,509,20,26),((396.5,489,8.3,9),(628,490,8.3,9)))
EYES['own']=('7A4826','331A0C'); EYETOP[0]=.35; LIGHT.update(key=1000,fill=430,rim=1200,rimr=800,top=650); FURSET.update(streak=.24,pale=.2)
C=dict(fur='B9743A',fur2='C68A4C',tan='FAD195',belly='FEE9CD',blush='FFC3AD',bill='5F534F',paw='885E47')
OPEN=dict(out=[(424,640),(428,656),(437,673),(450,690),(468,705),(490,714),(515,717.5),(540,714),(562,705),(580,690),(593,673),(602,656),(606,640),(515,632)],tongue=(517,684,49,36),depth=.6,dark='2A0A08',low='5A1A14',tcol='D4685C')
BLUSH=[(315,574,40,41,C['blush']),(718,574,40,41,C['blush'])]
BROW=([(344,425),(356,414),(374,407),(394,408),(408,415)],[(690,425),(678,414),(660,407),(640,408),(626,415)]); browcol='4A2A18'; browR=.030; browshape=[.2,.7,1,1,.8,.02]
chin=.42; chinrow=(690,738); neck=(.52,.10)
BODYPTS=[(680,0,0,0),(705,1.0,.7,.8),(735,1.7,1.25,1.35),(765,2.0,1.65,1.6),(820,2.15,2.05,1.85),(900,2.3,2.35,2.0),(1000,2.35,2.55,2.1),(1100,2.3,2.5,2.1),(1180,2.0,2.2,1.9),(1200,0,0,0)]
arm=[(345,.05,806,.70),(275,-.03,862,.66),(226,-.12,922,.55),(208,-.22,962,.46)]
fitrows=(700,930); fitinset=.09
def shape(x,y,z): return .15*np.exp(-(((x-.03)/1.6)**2+((z-Z(600))/.6)**2)**1.1)+.16*np.exp(-(((x-.03)/1.0)**2+((z-Z(700))/.3)**2)**1.1)
def colour(p,n=None):
    x,y,z=p.T; x=x-.035; fr=ss(.2,-.9,y); nz=field(p,2.2,5)*.05; q=np.hypot(x/2.15,(z-Z(655))/.98)+nz; t=ss(1.25,.55,q)*fr; o=lin(C['fur'])*(1-ss(Z(420),Z(260),z))[:,None]+lin(C['fur2'])*ss(Z(420),Z(260),z)[:,None]; return o*(1-t[:,None])+lin(C['tan'])*t[:,None]
def comb(p,n):
    o=np.array([.03,-2.6,Z(560)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True); b=ss(-.6,1.6,p[:,1])[:,None]; v=v*(1-b)+b*np.array([0,0,-1.]); low=ss(Z(600),Z(700),p[:,2])[:,None]; return v+low*np.array([0,0,-.4])+.22*np.c_[field(p,2.6,31),field(p,2.6,32),field(p,2.6,33)]
def hair(p): x,y,z=p.T; return .19+.05*ss(-1.6,1.2,y)-.07*np.exp(-((x/1.6)**2+((z-Z(600))/.8)**2))*(y<0)
def bodycolour(p):
    x,y,z=p.T; q=np.hypot((x-.03)/1.95,(z-Z(985))/2.55)+field(p,2.5,9)*.02; t=(ss(1.05,.93,q)*(y<0))[:,None]; return lin(C['fur'])*(1-t)+lin(C['belly'])*t
def body_len(p): return .24-.08*ss(1.7,2.2,np.abs(p[:,0]))
def bill(c):
    n,m=150,280; u=np.linspace(0,1,n); th=np.linspace(0,2*np.pi,m,endpoint=False); ax=np.array([0,.3,.55,.68,.9,1.2,1.38,1.47,1.6]); tb=np.array([492,495,507,518,538,560,577,588,592.]); R=[]
    for a in u:
        plan=(max(0,1-max(0,(a-.62)/.38)**2.6))**.5; w=(1.45-.12*float(ss(.10,.34,a))+.02*float(ss(.45,.75,a)))*(.10+.90*plan); y=-1.9-2.45*a; k=float(ss(0,.72,a)); ex=.62+.12*k
        cx_=np.sign(np.cos(th))*np.abs(np.cos(th))**ex; sz=np.abs(np.sin(th))**ex; x=w*cx_; g=(1-k)**1.1; xr=np.abs(x)*1.45/max(w,1e-3)*min(1,w/1.2)
        zt=g*np.interp(xr,ax,Z(tb))+(1-g)*(Z(602)-.06*(np.abs(x)/1.36)**2.5+.02*np.exp(-(x/.5)**2)); zb=(1-k)*Z(640)+k*(Z(658)+.13*np.exp(-(x/.50)**2)); zm=(1-k)*Z(611)+k*Z(631)
        lip=float(ss(.86,1.,a)); zt=zt*(1-lip*.45)+zm*lip*.45; zb=zb*(1-lip*.35)+zm*lip*.35
        z=np.where(np.sin(th)>0,zm+(zt-zm)*sz,zm+(zb-zm)*sz); R.append(np.stack([x+.045,np.full(m,y),z],1))
    e=R[-1].mean(0); R.append(np.repeat((e+np.array([0,-.01,0]))[None],m,0)); R=np.array(R); I=np.arange((n+1)*m).reshape(n+1,m); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); V=smooth(R.reshape(-1,3),F,30); V[-m:]=V[-2*m:-m].mean(0)+np.array([0,-.004,0]); N_=normals(V,F)
    if N_[(np.abs(V[:,0])<.1)&(V[:,2]>Z(560))].mean(0)[2]<0: N_=-N_
    dk=np.zeros(len(V))
    for s in (-1,1): e=np.hypot((V[:,0]-.045-s*.50)*math.cos(.5*s)+(V[:,2]-Z(543))*math.sin(.5*s),((V[:,2]-Z(543))*math.cos(.5*s)-(V[:,0]-.045-s*.50)*math.sin(.5*s))*1.5); h=ss(.10,.05,e)*(N_[:,2]>0); V=V-N_*(1.0*.16*h)[:,None]; dk=np.maximum(dk,h)
    ridge=np.exp(-((V[:,2]-(Z(513)-.10*(V[:,0]/.6)**2))/.012)**2)*(np.abs(V[:,0])<.62)*(V[:,1]>-2.9); V=V-N_*(.012*ridge)[:,None]
    m_=N('bill'); tc=m_.n('TexCoord'); w=m_.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':16,'Detail':5}); v2=m_.n('TexVoronoi',ins={'Vector':tc.outputs['Object'],'Scale':14}); h=m_.math('ADD',w.outputs[0],m_.math('MULTIPLY',v2.outputs[0],.35)); b=m_.n('Bump',ins={'Strength':.5,'Distance':.018,'Height':h}); m_.bsdf(Base_Color=attr(m_,'Col').outputs['Color'],Roughness=.52,Specular_IOR_Level=.35,Normal=b.outputs[0])
    under=np.maximum(ss(.1,-.6,N_[:,2]),.8*ss(Z(614),Z(640),V[:,2])*ss(-2.6,-3.2,V[:,1])); vcol(mesh('bill',V,F,m_.m),'Col',lin(C['bill'])*(1-.55*under-.4*ridge)[:,None]*(1-.92*dk)[:,None]); return V,F
def own(c):
    bill(c)
    # the lower lip of the bill
    L=pt([(421,640),(424,657),(433,676),(447,695),(466,711),(489,722),(515,726),(541,722),(564,711),(583,695),(597,676),(606,657),(609,640)]); L=fine(L,80); y=c._surf0(L[:,0],L[:,1]); t=np.linspace(-1,1,80); r=.088-.025*np.abs(t)**2; tubeline('lowbill',np.c_[L[:,0],y-.10-.12*(1-t**2),L[:,1]],r,mat_plain('lowbill','A78E78',rough=.5,spec=.35,bump=.3,scale=30),res=20)
    c.ears={}; hf=c._hf
    prof=([0,.10,.22,.32,.40,.47,.55,.65,.78,.90,1.],[0,.20,.40,.52,.66,.80,.90,.88,.70,.36,0],[-.42,-.38,-.22,.02,.20,.27,.20,.0,-.28,-.42,-.46])
    for s in (-1,1):
        V,F,t,L=cup(c,s,(272,.40,366),30,lean=.05,prof=prof,size=(.56,.62),fold=(.12,.06)); V=V; inn=t<.36; vcol(mesh('ear',V,F,c.ms),'Col',lin('7A4422')*inn[:,None]+lin(C['fur'])*.8*(~inn)[:,None]); tr=cKDTree(V); ce=V.mean(0)
        G=lambda p,tr=tr,t=t:t[tr.query(p)[1]]
        fur('fur_ear',V,F,c.n(60000),lambda p,n,ce=ce,G=G:np.where((G(p)<.40)[:,None],(ce-p)*.6+np.array([0,.4,-.5]),(p-ce)+np.array([0,.25,-.35])),lambda p,G=G:np.where(G(p)<.42,.10,.15),lambda p,q,G=G:np.where((G(p)<.36)[:,None],lin('7A4422'),lin(C['fur2'])),c.mf,lambda p:hf(p)>-.05,seed=3+s)
    # paws
    for s in (-1,1):
        ax=512+100*c.cx; o=np.array([X(205) if s<0 else X(2*ax-205),-.32,Z(1000)]); D,F=cubesphere(70); V=D*np.array([.50,.44,.72]); 
        for k in (-.25,.0,.25): V[:,1]+=.16*np.exp(-((V[:,0]-k)/.035)**2)*ss(.15,-.25,V[:,2])*(D[:,1]<0)
        V[:,0]*=1+.10*ss(.3,-.4,V[:,2]); V=smooth(V,F,1)+o; vcol(mesh('paw',V,F,mat_plain('paw','',rough=.6,spec=.3,bump=.6,scale=16,attrn='Col')),'Col',np.tile(lin(C['paw']),(len(V),1)))
GOG=dict(BZ=1.02,BK=.50)
def goggles(c,col='159994'):
    mt=mat_plain('gog',col,rough=.28,spec=.5,coat=.35); band(c.HV,c.HF,GOG['BZ'],GOG['BK'],.155,.028,mat_plain('strap',col,rough=.6,spec=.3,bump=.5,scale=60),center=(.035,0),lift=.02)
    a=np.linspace(0,2*np.pi,160,endpoint=False); cen=[]
    for s in (-1,1):
        px_=(395,327) if s<0 else (641,327); y0=c._surf0(np.array([X(px_[0])]),np.array([float(Z(px_[1]))]))[0]
        n=np.array([s*.26,-1.,.62]); n/=np.linalg.norm(n); e1=np.cross([0,0,1],n); e1/=np.linalg.norm(e1); e1*=np.sign(e1[0]); e2=np.cross(n,e1); e2*=np.sign(e2[2]); o=np.array([X(px_[0]),y0-.40,Z(px_[1])]); cen.append((o,n,e1,e2)); rot=-s*.20
        q=np.sign(np.cos(a))*np.abs(np.cos(a))**.92,np.sign(np.sin(a))*np.abs(np.sin(a))**.92; ex,ey=q[0]*.93,q[1]*.74; ey=ey*(1+.10*s*-np.cos(a)*0); x_=ex*np.cos(rot)-ey*np.sin(rot); y_=ex*np.sin(rot)+ey*np.cos(rot)
        def ring(k,h): return o+(x_*k)[:,None]*e1+(y_*k)[:,None]*e2+h*n
        prof=[(.80,-.02),(.80,.05),(.83,.10),(.90,.125),(.97,.12),(1.02,.07),(1.03,.0),(1.02,-.03),(1.055,-.05),(1.085,-.12),(1.09,-.30),(1.085,-.38),(1.10,-.41),(1.10,-.50),(1.05,-.60)]
        loft('goggle',[ring(k,h) for k,h in prof],mt)
        g=N('glass%d'%s); tr=g.n('BsdfTransparent'); tr.inputs[0].default_value=(.80,.93,.93,1); gl=g.n('BsdfGlossy'); gl.inputs['Roughness'].default_value=.5; df=g.n('BsdfDiffuse'); df.inputs[0].default_value=(.75,.9,.9,1); u=attr(g,'gl').outputs['Fac']; m1=g.n('MixShader'); g.set(m1.inputs[0],g.math('MULTIPLY_ADD',u,.55,.16)); g.t.links.new(tr.outputs[0],m1.inputs[1]); g.t.links.new(df.outputs[0],m1.inputs[2]); m2=g.n('MixShader'); m2.inputs[0].default_value=.06; g.t.links.new(m1.outputs[0],m2.inputs[1]); g.t.links.new(gl.outputs[0],m2.inputs[2]); g.t.links.new(m2.outputs[0],g.out.inputs[0])
        rr=np.linspace(0,1,30)[1:]; V=np.r_[o[None]+n*.09,np.concatenate([ring(.81*r,.02+.07*(1-r*r)) for r in rr])]; I=np.arange(29*160).reshape(29,160)+1; Q=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); me=bpy.data.meshes.new('lens'); me.from_pydata(V.tolist(),[],[[0,1+(j+1)%160,1+j] for j in range(160)]+Q.tolist()); me.shade_smooth(); ob=bpy.data.objects.new('lens',me); bpy.context.scene.collection.objects.link(ob); me.materials.append(g.m)
        l=(V-o) @ np.stack([e1,e2],1); d=l[:,0]*.80-l[:,1]*.60; st=ss(.05,.01,np.abs(d+.12)-.06)+.8*ss(.03,.0,np.abs(d-.12)-.02); me.attributes.new('gl','FLOAT','POINT').data.foreach_set('value',(st*ss(1,.7,np.hypot(l[:,0]/.70,l[:,1]/.54))).astype(np.float32))
        # the clip to the strap
        D,F=cubesphere(20); g_=np.sign(D)*np.abs(D)**.4; w=o+e1*s*.97-n*.22-e2*.10; mesh('clip',w+g_[:,:1]*.12*e1+g_[:,1:2]*.14*n+g_[:,2:]*.20*e2,F,mt)
    (o1,n1,a1,b1),(o2,n2,a2,b2)=cen; t=np.linspace(0,1,40)[:,None]; p=o1+a1*.80+b1*.05; q=o2-a2*.80+b2*.05; L=p*(1-t)+q*t+np.sin(t*np.pi)*np.array([0,-.10,.18]); T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); U=np.tile(np.array([0,-.9,.42]),(40,1)); W=np.cross(T,U); W/=np.linalg.norm(W,axis=1,keepdims=True); an=np.linspace(0,2*np.pi,28,endpoint=False); sec=np.c_[np.sign(np.sin(an))*np.abs(np.sin(an))**.6*.07,np.sign(np.cos(an))*np.abs(np.cos(an))**.6*.14]; sweep('bridge',L,U,W,sec,mt)
    c.gog=cen
def gkeep(p): return ~(np.abs(bandd(p,GOG['BZ'],GOG['BK']))<.13)
def glen(p):
    k=.45+.55*ss(.13,.40,np.abs(bandd(p,GOG['BZ'],GOG['BK'])))
    for x0 in (393,643): k=k*(.35+.65*ss(.85,1.25,np.hypot((p[:,0]-X(x0))/.95,(p[:,2]-Z(330))/.80))*1) if True else k
    return np.where(p[:,1]<0,k,.45+.55*ss(.13,.40,np.abs(bandd(p,GOG['BZ'],GOG['BK']))))
WEAR=dict(goggles=goggles); WEARKEEP=dict(goggles=gkeep); WEARLEN=dict(goggles=glen)
import wear
OVER=dict(lily=('boater',-.75))
WEAR.update(boater=wear.boater,lily=wear.lily); WEARKEEP.update(boater=wear.inside_hat(wear.BOA,3.,-.06))
def build(**k): k.setdefault('wear',('goggles',)); return animal.build(c,**k)
