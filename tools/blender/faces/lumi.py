"""Lumi, fitted to the original face picture and sheet."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='lumi'; BODYREF='lumi_body'; MIDROW=560; FUR=0.; cx=-.015; smooth_fur=False; skinmat=skinmat_; HEADN=260; SMOOTH=70; bodyn=260
HW=[(273,0),(275,.4),(283,.85),(300,1.25),(320,1.58),(340,1.85),(360,2.04),(400,2.31),(440,2.52),(480,2.65),(520,2.73),(560,2.77),(600,2.795),(630,2.80),(660,2.76),(680,2.70),(700,2.59),(720,2.41),(740,2.11),(760,1.69),(775,1.27),(785,.8),(791,0)]
FD=[(273,0),(275,.4),(283,.85),(300,1.25),(340,1.75),(400,2.15),(460,2.38),(540,2.55),(620,2.68),(680,2.62),(720,2.4),(750,1.95),(772,1.4),(785,.8),(791,0)]
BD=[(273,0),(275,.4),(283,.85),(300,1.3),(340,1.95),(400,2.45),(460,2.72),(540,2.85),(620,2.82),(680,2.6),(720,2.25),(750,1.8),(772,1.25),(785,.7),(791,0)]
eyepair(507.5,[(360,452),(378,454),(395,461),(410,474),(421,491),(428,513),(430.5,540),(428,565),(420,585),(405,598.5),(385,606.5),(365,607.5),(340,606),(315,601),(298,590),(289,572),(283,548),(281.5,525),(286,502),(295,482),(310,466),(333,455)],
  [(362,466),(380,467),(397,473),(411,484),(420,498),(427,516),(429.5,540),(427.5,564),(419.5,584),(405,597.5),(385,605.5),(365,606.5),(341,605),(317,600),(300,588),(292,570),(289,550),(291,528),(299,507),(312,488),(330,474),(346,468)],
  (376.5,545,53,61.5),(382,546,43,47),((396.5,519.5,15,15),(620,520,14.5,15)))
EYES['own']=('8A5A18','3A1E06'); EYETOP[0]=.25; LIGHT.update(key=950,fill=430,rim=560,rimr=420,top=330,warm=.6)
C=dict(fur='58B974',light='DDE58C',low='B8A83C',blush='FF8A72',spot='1F9C74',plate='FBDD86',edge='F0C870',groove='B8842E',shell='8A5E16',rim='B9822C')
LINES=[[(412,646),(425,657),(445,667),(470,674),(495,677),(520,677),(545,673),(570,665),(588,655),(600,646)]]; ENDS=[(X(410),Z(645),-.85,.4),(X(602),Z(645),.85,.4)]; line='3E4A12'; lineR=.021
BLUSH=[]; skin=(1,1,1); bodyskin=1.
BROW=([(322,403),(335,387),(352,376),(370,370),(388,369),(400,375)],[(692,409),(680,392),(663,378),(645,371),(628,370),(616,377)]); browcol='43351C'; browR=.092
chin=0.; neck=(.42,.16); crease=(.30,.05,.12,.15); chinrow=(760,800)
BODYPTS=[(745,0,0,0),(760,.9,.85,.9),(800,1.02,1.0,1.0),(818,1.2,1.15,1.1),(835,1.62,1.42,1.3),(870,1.85,1.72,1.5),(930,2.0,1.98,1.6),(1024,2.12,2.12,1.65),(1100,2.1,2.1,1.6),(1180,1.8,1.8,1.4),(1200,0,0,0)]
arm=[(352,.05,868,.24),(306,.0,920,.42),(264,-.05,990,.55),(242,-.12,1075,.6)]
fitrows=(872,1024); fitinset=0.
def shape(x,y,z):
    x=x+.045; g=lambda a,b,r,q,p=1.15:np.exp(-(((x-a)/r)**2+((z-Z(b))/q)**2)**p); m=.42*g(0,632,1.05,.42,1.3)+.16*g(0,690,1.1,.4)
    for s in (-1,1): m=m+.14*g(s*2.0,650,.65,.5)-.05*g(s*1.4,530,.8,.7)
    L=fine(pt(LINES[0])); d,i=cKDTree(L).query(np.c_[x-.045,z]); return m-(z<L[i,1])*ss(1.15,.8,np.abs(x))*.16*np.exp(-(d/.26)**2)
def surfpt(d):
    b=c._bvh; h=b.ray_cast(Vector((cx,0,0))+Vector(d)*8,-Vector(d))[0]; return np.array(h)
SP=[]
for s in (-1,1):
    for y,z,r in ((.77,-.73,.27),(1.17,-.40,.34),(1.95,.12,.40),(1.34,-1.33,.32),(1.95,-.75,.20),(2.1,1.09,.36),(1.2,1.55,.36),(.35,1.95,.30),(.72,-1.62,.10)): SP.append((s*2.2*math.sqrt(max(.05,1-(y/2.9)**2-(z/2.7)**2)),y,z,r))
SP+= [(0,2.6,.95,.34),(0,2.85,-.05,.36),(0,2.5,-1.1,.32),(0,1.6,2.05,.36),(0,.5,2.4,.36),(-.85,2.6,-.45,.28),(.85,2.6,-.45,.28)]
def spotw(p):
    q=p.copy(); w=np.zeros(len(p))
    for (a,b,r,h,pt_) in ((507.5,349,.36,.31,1),(510,287,.50,.235,0),(422,313,.37,.185,0),(594,313,.33,.185,0)):
        x,z=(p[:,0]-X(a))/r,(p[:,2]-Z(b))/h; x=x*(1+.45*pt_*ss(0,-1,z)); w=np.maximum(w,ss(1.05,.95,np.hypot(x,z))*(p[:,1]<.3))
    if not hasattr(c,'_SP'):
        c._bvh=BVHTree.FromPolygons(c.HV.tolist(),c.HF.tolist()); c._SP=[(surfpt(np.array([x,y,z])/np.linalg.norm([x,y,z])),r) for x,y,z,r in SP]
    for o,r in c._SP: w=np.maximum(w,ss(1.05,.95,np.linalg.norm(p-o,axis=1)/r+.10*field(p,2.2,3)))
    return w
def colour(p,n=None):
    x,y,z=p.T; ax=np.abs(x+.045)*100; py=512-z*100; fr=ss(.55,-.2,y); top=P(np.array([0,28,60,90,118,150,190,225,250,266.]),np.array([576,578,590,606,614,612,602,596,606,640.]))(np.clip(ax,0,266)); side=P(np.array([600,640,690,720,750,775.]),np.array([262,268,262,228,172,118.]))(np.clip(py,600,775)); t=ss(-14,14,py-top)*ss(16,-14,ax-side)*fr
    o=lin(C['fur'])*(1+.22*ss(Z(560),Z(330),z)*np.exp(-(x/1.3)**2)*(y<0))[:,None]; lo=lin(C['light'])*(1-ss(Z(690),Z(785),z))[:,None]+lin(C['low'])*ss(Z(690),Z(785),z)[:,None]; o=o*(1-t[:,None])+lo*t[:,None]
    for s in (-1,1): b=np.hypot((x+.045-s*2.07)/.62,(z-Z(642))/.50); w=np.exp(-b**3*.9)*fr*.88; o=o*(1-w[:,None])+lin(C['blush'])*w[:,None]
    if hasattr(c,'HV'): w=spotw(p)*(1-t); o=o*(1-w[:,None])+lin(C['spot'])*w[:,None]
    return o*(1-.25*ss(Z(775),Z(791),z))[:,None]
PL=[(504,840),(482,827),(444,823),(412,830),(386,858),(367,898),(364,928),(380,944),(440,948),(504,945)]
def plates(p):
    q=np.c_[-np.abs(p[:,0]+.02)-.02,p[:,2]]; a=-sdist(q,pt(PL)); ex,ez=1.62-.45-np.abs(p[:,0]+.02),Z(960)-.45-p[:,2]; b=.45-np.hypot(np.minimum(ex,0),np.minimum(ez,0))+np.minimum(np.maximum(np.minimum(ex,ez),0),9); return np.maximum(a,b)
def bodyshape(V,F):
    n_=normals(V,F)
    if ((V-V.mean(0))*n_).sum()<0: n_=-n_
    t,a,b=c._bp; arm_=np.minimum(a(V),b(V))<np.clip(t(V)*1.6,-3,3); d=plates(V); k=(V[:,1]<-.2)&(~arm_)&(V[:,2]<Z(815)); return V+n_*(k*(.09*ss(-.02,.10,d)-.04*np.exp(-(d/.05)**2)))[:,None]
def bodycolour(p):
    x,y,z=p.T; t,a,b=c._bp; d=np.minimum(a(p),b(p))-np.clip(t(p)*1.6,-3,3); arm_=ss(.02,-.02,d); nk=ss(Z(822),Z(812),z); g=lin(C['fur'])*np.ones((len(p),1)); fr=ss(-.3,-.8,y)[:,None]*nk[:,None]; g=g*(1-fr*.6)+lin('7E9A3A')*fr*.6
    w=np.zeros(len(p))
    for s in (-1,1):
        for sx,sz,r in ((2.55,940,.13),(2.78,985,.17),(2.48,985,.11),(2.62,1025,.15),(2.95,1035,.15),(2.3,905,.08)): w=np.maximum(w,ss(1.08,.95,np.hypot((x+.015-s*sx)/r,(z-Z(sz))/(r*1.15)))*(y<.3))
    g=g*(1-(w*arm_)[:,None])+lin(C['spot'])*(w*arm_)[:,None]; dp=plates(p); pl=ss(.0,.05,dp)[:,None]*(y<0)[:,None]; gr=np.exp(-(dp/.035)**2)[:,None]*(y<0)[:,None]; ch=lin(C['edge'])*(1-pl)+lin(C['plate'])*pl; ch=ch*(1-.55*gr)+lin(C['groove'])*.55*gr; bodyw=((1-nk)*(1-arm_))[:,None]; return g*(1-bodyw)+ch*bodyw
def own(c):
    for s,x in ((-1,478.5),(1,531)): hole(c,x,600,8.5,5.6,-s*-.75 if s<0 else .75)
    # the shell on the back
    D,F=cubesphere(90); V=D*np.array([2.45,1.35,2.38])+np.array([-.02,1.35,Z(985)]); N_=fib(46); k=cKDTree(N_); dd,ii=k.query(D,2); e=dd[:,1]-dd[:,0]; V=V+D*(.05*ss(0,.10,e))[:,None]; rim_=ss(.12,.0,np.abs(D[:,1]+.25)-.05); V=V+D*np.array([1,0,1])*(rim_*.14)[:,None]; cl=lin(C['shell'])*(.45+.75*ss(0,.12,e))[:,None]; cl=cl*(1-rim_[:,None])+lin(C['rim'])*rim_[:,None]; vcol(mesh('shell',V,F,mat_plain('shell','',rough=.5,spec=.3,bump=.10,scale=12,attrn='Col')),'Col',cl)
def flower(c,col='F0506E',at=(754,384),r=1.12,nrm=(.42,-.86,.30)):
    n=np.array(nrm); n/=np.linalg.norm(n); e1=np.cross([0,0,1],n); e1/=np.linalg.norm(e1); e1*=np.sign(e1[0]); e2=np.cross(n,e1); e2*=np.sign(e2[2]); o=np.array([X(at[0]),-1.05,Z(at[1])]); m=mat_plain('petals','',rough=.55,spec=.25,sss=.15,attrn='Col')
    a,b=56,46; t=np.linspace(0,1,a); q=np.linspace(-1,1,b); T,Q=np.meshgrid(t,q,indexing='ij')
    for i in range(5):
        th=math.radians(140+72*i); d=e1*math.cos(th)+e2*math.sin(th); s=np.cross(n,d); W=r*.47*P(np.array([0,.12,.35,.68,.86,.96,1]),np.array([.16,.26,.62,1,.86,.48,.04]))(T); L_=T*r*(1-.12*np.abs(Q)**2.5*ss(.4,.9,T)); H=.16*r*np.sin(T*np.pi*.62)-.20*r*np.clip(T-.55,0,1)**1.6+.05*r*Q*(1-T)-.012*r*np.cos(Q*np.pi*3)*T**2+.05*r*(1-np.abs(Q))*T-.14*r*(1-T)**2+.16*r*Q**2*T*(1-.6*T)+.045*r*np.sin(Q*5+i*2.1)*T**3-.10*r*np.exp(-(Q/.10)**2)*T*(1-T)
        V=o+L_[...,None]*d+(Q*W)[...,None]*s+H[...,None]*n; I=np.arange(a*b).reshape(a,b); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); ob=mesh('petal',V.reshape(-1,3),F,m); k=ss(.55,.0,T)[...,None]; vein=np.exp(-((np.abs(np.sin(Q*7.5))/.16)**2))*ss(.95,.2,T)*.28; cl=(lin(col)*(1-k)+lin(col)*np.array([.36,.05,.16])*k)*(1-vein)[...,None]*(1+.18*ss(.6,1,T))[...,None]; vcol(ob,'Col',cl.reshape(-1,3)); md=ob.modifiers.new('t','SOLIDIFY'); md.thickness=.045
    y=mat_plain('stamen','F2A51E',rough=.5,spec=.3); s=np.linspace(0,1,24)[:,None]; tip=o+n*.75+e1*.30+e2*.50; L=o+n*.05+s*(tip-o)+np.sin(s*np.pi)*n*.06; tubeline('stamen',L,np.linspace(.065,.045,24),y,res=14); b_=mat_plain('pollen','FFC93A',rough=.6,spec=.2); R=np.random.default_rng(3); D,F=cubesphere(8); Vs=[];Fs=[]
    for i in range(20): k=R.uniform(.62,1.02); v=R.normal(size=3); v/=np.linalg.norm(v); Vs.append(D*R.uniform(.05,.068)+o+n*.05+k*(tip-o)+v*.12); Fs.append(F+i*len(D))
    mesh('pollen',np.concatenate(Vs),np.concatenate(Fs),b_)
WEAR=dict(flower=flower); WEARKEEP={}; WEARLEN={}
import wear
OVER=dict(flower=('sunhat',-2.0))
WEAR.update(garland=wear.garland,sunhat=wear.sunhat)
def build(**k): k.setdefault('wear',('flower',)); return animal.build(c,**k)
