"""Koda, fitted to the original face picture and sheet."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='koda'; MIDROW=580; FUR=.045
HW=[(340,0),(342,.45),(348,.85),(360,1.27),(380,1.65),(400,1.92),(430,2.22),(460,2.42),(500,2.62),(540,2.75),(580,2.83),(610,2.86),(640,2.87),(665,2.81),(690,2.70),(710,2.56),(730,2.35),(750,2.09),(770,1.67),(782,1.2),(790,.6),(793,0)]
FD=[(340,0),(342,.4),(350,.95),(370,1.5),(400,1.9),(440,2.2),(500,2.45),(560,2.55),(620,2.58),(680,2.52),(720,2.35),(750,2.05),(772,1.6),(786,.9),(793,0)]
BD=[(340,0),(342,.4),(350,.9),(370,1.4),(400,1.8),(440,2.15),(500,2.42),(560,2.52),(620,2.45),(680,2.2),(720,1.9),(750,1.5),(772,1.1),(786,.6),(793,0)]
cx=-.02; nf=2.05; nb=2.15
eyepair(510,[(378,516),(396,518),(409,526),(419,540),(427,558),(429,580),(427,599),(419,613),(406,624),(390,629),(375,629),(360,624),(345,613),(334,595),(330,575),(332,555),(339,539),(349,527),(362,519)],
  [(376,524),(394,527),(407,535),(417,547),(424,562),(426,580),(424,597),(416,611),(404,622),(390,628),(375,628),(361,623),(347,612),(337,595),(333,575),(336,557),(343,544),(353,533),(364,527)],
  (389.5,580,37,49),(391,579,25,35),((394.5,554,12.5,12),(620,554,12.5,12)))
C=dict(fur='C3C3C4',dark='9A999B',tan='FCF9F4',blush='FFE0DC',ear='FFF8F2')
LIGHT.update(warm=.35,key=1060,fill=380,rim=1300,rimr=800,top=420,world=.60); EYES['own']=('5E3F28','1E120A'); EYETOP[0]=.8; FURSET.update(streak=.27)
LINES=[[(426,661),(434,664),(446,671),(456,677),(472,681),(490,684),(512,683.5),(532,684),(552,681),(566,677),(576,671),(588,664),(597,660)]]
OPEN=dict(out=[(449,674),(456,677),(472,681.5),(490,684),(512,683.5),(532,684),(552,681),(566,677),(573,674),(567,688),(558,704),(546,718),(531,728),(512,733),(492,729),(477,719),(464,704),(455,688)],tongue=(511,722,41,27),depth=.55,dark='3A0D09',low='5A1512',tcol='E08C86')
ENDS=[(X(427),Z(661),-.8,.35),(X(596),Z(660.5),.8,.35)]
BLUSH=[(323,649,43,40,C['blush']),(696,650,43,40,C['blush'])]
BROW=([(351,460),(360,450),(373,443),(388,441),(400,444)],[(664,460),(655,450),(642,443),(627,441),(615,444)]); browcol='5F5B5E'; browR=.055
chin=.30; chinrow=(742,790)
BODYPTS=[(720,0,0,0),(745,.8,.6,.7),(775,1.2,1.15,1.25),(800,1.5,1.55,1.5),(860,1.9,2.05,1.8),(940,2.15,2.4,2.0),(1020,2.2,2.6,2.1),(1100,2.2,2.6,2.1),(1180,2.0,2.3,1.9),(1200,0,0,0)]
arm=[(355,.05,866,.72),(285,-.02,910,.72),(248,-.12,985,.66),(235,-.2,1080,.62)]
taper=(815,.12,50); fitrows=(768,1024)
def shape(x,y,z):
    g=lambda a,b,r,q:np.exp(-(((x-a)/r)**2+((z-Z(b))/q)**2)**1.1)
    return .30*g(-.02,672,1.0,.50)+.10*g(-.45,668,.35,.2)+.10*g(.42,668,.35,.2)+.14*g(-.02,742,.8,.3)
def colour(p,n=None):
    x,y,z=p.T; fr=ss(.2,-.9,y); nz=field(p,2.2,5)*.05; q=np.hypot((x+.0)/1.0,(z-Z(728))/.85)+nz; t=ss(1.25,.55,q)*fr; o=lin(C['fur'])*np.ones((len(p),1)); return o*(1-t[:,None])+lin(C['tan'])*t[:,None]
def comb(p,n):
    o=np.array([0,-2.75,Z(560)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True); b=ss(-.6,1.6,p[:,1])[:,None]; v=v*(1-b)+b*np.array([0,0,-1.]); return v+.9*np.c_[field(p,4,31),field(p,4,32),field(p,4,33)]*.45
def hair(p):
    x,y,z=p.T; return .105+.04*ss(-1.6,1.2,y)-.05*np.exp(-((x/1.0)**2+((z-Z(655))/.6)**2))*(y<0)
def bodycolour(p):
    x,y,z=p.T; q=np.hypot((x+.02)/1.72,(z-Z(958))/1.66)+field(p,2.5,9)*.02; t=(ss(1.05,.93,q)*(y<0))[:,None]; return lin(C['fur'])*(1-t)*.97+lin(C['tan'])*t
def body_len(p): return .13+.05*(np.hypot((p[:,0]+.02)/1.72,(p[:,2]-Z(958))/1.66)<1)*(p[:,1]<0)
def head_keep(p): return ~((np.hypot((p[:,0]+.02)/.52,(p[:,2]-Z(594))/.66)<1)&(p[:,1]<-1.5))
def own(c):
    # nose
    py=[519,521,527,540,560,585,610,632,650,660,665,667]; w=[0,.10,.24,.38,.48,.545,.57,.555,.44,.29,.12,0]; f=[0,.16,.34,.50,.60,.66,.68,.66,.56,.42,.2,0]; D,F=cubesphere(80); T=Tube(py,w,f,[v*.7 for v in w],nf=2.1,nb=2); V=smooth(march(D,np.array([0,0,float(Z(594))]),T),F,10); yy=c._surf0(np.array([-.015]),np.array([float(Z(600))]))[0]; V=V+np.array([-.015,yy+.12,0])
    g=np.exp(-((V[:,0]+.10)/.34)**2-((V[:,2]-Z(560))/.30)**2); vcol(mesh('nose',V,F,mat_plain('nose','',rough=.5,spec=.35,bump=.35,scale=48,attrn='Col')),'Col',lin('1A191A')*(1-g[:,None])+lin('565355')*g[:,None])
    c.ears={}
    prof=([0,.10,.20,.30,.38,.46,.55,.66,.78,.90,1.],[0,.17,.33,.44,.56,.70,.84,.86,.68,.35,0],[-.10,-.08,.0,.18,.36,.44,.34,.06,-.25,-.40,-.44])
    for s in (-1,1):
        V,F,t,L=cup(c,s,(196,.28,452),22,lean=.0,prof=prof,size=(1.42,1.80),fold=(.06,.06),roll=s*0.); at=(L[:,0]-.16)/.68,(L[:,1]+.08)/.95; q=np.hypot(*at); pink=ss(1.1,.9,q)*(t<.5); vcol(mesh('ear',V,F,c.ms),'Col',lin(C['ear'])*pink[:,None]*.9+lin(C['dark'])*.8*(1-pink[:,None])); tr=cKDTree(V); ce=V.mean(0)
        G=lambda p,tr=tr,t=t,L=L:(lambda i:(t[i],L[i]))(tr.query(p)[1]); hf=c._hf
        out=lambda p,nn,ce=ce,s=s: (p-(ce+np.array([-s*.55,0,.75])))*1.0+np.array([0,.1,-.55])
        def isin(p,G=G): tt,l=G(p); return (np.hypot((l[:,0]-.16)/.68,(l[:,1]+.08)/.95)<1.0)&(tt<.5)
        ed=lambda p,G=G:.24+.20*ss(.4,.62,G(p)[0])*(1+1.0*ss(.2,-1.2,G(p)[1][:,1]))
        fur('fur_ear',V,F,c.n(150000),out,ed,lambda p,q:np.tile(lin(C['fur'])*.95,(len(p),1)),c.mf,lambda p,isin=isin:~isin(p)&(hf(p)>-.05),seed=3+s,clump=.6,clumps=c.n(3500),tilt=1.32)
        fur('fuzz_ear',V,F,c.n(90000),lambda p,nn,ce=ce,s=s:(p-(ce+np.array([-s*.9,0,.9])))+np.array([0,0,-.3]),lambda p:np.full(len(p),.26),lambda p,q:np.tile(lin(C['ear']),(len(p),1)),c.mf,lambda p,isin=isin:isin(p)&(hf(p)>0),seed=9+s,clump=.6)
# ---------- hat ----------
HAT=dict(at=(-.02,.10,-.17),tilt=-31)
def frame():
    a=math.radians(HAT['tilt']); R=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]]); return R,np.array(HAT['at'])
def hatlocal(p): R,o=frame(); return (p-o) @ R
def fabric(name,col,rings,scale=26):
    m=N(name); tc=m.n('TexCoord'); w1=m.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':3.2,'Detail':4}); w2=m.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':scale,'Detail':3}); a=attr(m,'Col').outputs['Color']
    c1=m.mix(m.step(.35,.7,w1.outputs[0]),a,m.mix(1.,a,(1.16,1.14,1.12),'MULTIPLY')); c1=m.mix(m.math('MULTIPLY',m.step(.42,.62,w2.outputs[0]),.55),c1,m.mix(1.,c1,(.72,.72,.76),'MULTIPLY')); b=m.n('Bump',ins={'Strength':.8,'Distance':.03,'Height':w2.outputs[0]}); m.bsdf(Base_Color=c1,Roughness=.9,Specular_IOR_Level=.1,Sheen_Weight=.35,Normal=b.outputs[0]); return m.m
def buckethat(c,col='9478A8'):
    # half profile: inside of the crown, band, brim (over and under)
    crown=[(1e-4,3.62),(.45,3.60),(.95,3.55),(1.42,3.36),(1.76,3.0),(1.96,2.52),(2.12,1.95),(2.24,1.28),(2.36,.92),(2.40,.82)]
    brim=[(2.46,.72),(2.54,.64),(2.74,.43),(2.96,.21),(3.18,.0),(3.34,-.15),(3.40,-.23),(3.405,-.29),(3.36,-.32),(3.28,-.26)]; under=[(3.05,-.03),(2.8,.22),(2.55,.60),(2.40,.72),(2.33,.80),(2.25,.95),(2.12,1.4)]
    prof=np.array(crown+brim+under,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]; t=np.linspace(0,d[-1],1400); pr=np.c_[np.interp(t,d,prof[:,0]),np.interp(t,d,prof[:,1])]; pr=smoothline(pr,440); pr[0,0]=1e-4
    k=360; a=np.linspace(0,2*np.pi,k,endpoint=False); r=pr[:,0]; top=t<d[len(crown)-1]; br=(t>d[len(crown)])&(t<d[len(crown)+6]); un=t>d[len(crown)+8]
    V=np.stack([np.outer(r,np.cos(a)),np.outer(r,np.sin(a))*.98,np.repeat(pr[:,1:2],k,1)],-1); rr=r[:,None]; 
    wob=.030*np.sin(3*a+.7)[None]*ss(2.4,3.3,rr)+.012*np.sin(7*a)[None]*ss(2.4,3.3,rr); V[...,2]+=wob; V[...,:2]*=(1+.012*np.sin(2*a+1)[None]*ss(0,2,rr))[...,None]
    pf=field(V.reshape(-1,3),1.4,77).reshape(V.shape[:2])*.035*top[:,None]; V[...,2]+=pf
    # stitched rings on the brim, a seam at the band, two seams over the crown
    s=(t-d[len(crown)])/.135; ring=np.exp(-((s-np.round(s))/.20)**2)*(br|un); seam=np.exp(-((t-d[len(crown)-1]-.02)/.030)**2)+.75*np.exp(-((t-d[3]-.0)/.028)**2)+.45*np.exp(-((t-d[len(crown)-1]+.16)/.020)**2); H=-(ring*.022+seam*.05); V[...,2]+=H[:,None]; dark=np.clip(.72*ring+.98*seam,0,1)[:,None]*np.ones(k)[None]
    I=np.arange(len(pr)*k).reshape(-1,k); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); R,o=frame(); cl=lin(col)[None]*(1-dark.reshape(-1,1)*.75)**np.array([1,1.1,.9]); cl[np.repeat(un,k)]*=.62
    vcol(mesh('hat',V.reshape(-1,3) @ R.T+o,F,fabric('hat',col,8,34)),'Col',cl)
def hatkeep(p): q=hatlocal(p); r=np.hypot(q[:,0],q[:,1]); return ~((q[:,2]>.72)&(r<2.5))
WEAR=dict(hat=buckethat); WEARKEEP=dict(hat=hatkeep); WEARLEN={}
import wear
WEAR.update(crown=wear.crown,beanie=wear.beanie); WEARKEEP.update(beanie=wear.inside_hat(wear.BEA,3.,-.45))
def build(**k): k.setdefault('wear',('hat',)); return animal.build(c,**k)
