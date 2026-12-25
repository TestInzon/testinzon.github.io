"""Roo, fitted to the original face picture and sheet."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='roo'; MIDROW=660; nosesoft=14; FUR=.03; cx=-.02
HW=[(374,0),(376,.35),(384,.75),(400,1.12),(435,1.57),(470,1.85),(512,2.07),(560,2.20),(600,2.28),(640,2.38),(680,2.49),(710,2.545),(740,2.55),(765,2.50),(785,2.39),(805,2.21),(825,1.93),(843,1.60),(856,1.2),(868,.7),(876,0)]
FD=[(374,0),(376,.35),(384,.75),(400,1.12),(435,1.62),(480,1.98),(540,2.22),(620,2.33),(700,2.36),(770,2.34),(810,2.25),(840,1.95),(860,1.5),(870,1.05),(876,0)]
BD=[(374,0),(376,.35),(384,.75),(400,1.12),(435,1.62),(480,2.0),(540,2.28),(620,2.42),(700,2.36),(770,2.15),(810,1.85),(840,1.4),(860,.9),(870,.5),(876,0)]
nf=2.0; nb=2.1
eyepair(513,[(380,579),(398,582),(413,592),(424,608),(432,630),(435,655),(433,680),(426,698),(412,708),(396,712.5),(378,711),(360,706),(344,696),(330,680),(323,658),(323,636),(329,612),(341,594),(358,583)],
  [(380,590),(396,592),(410,598),(421,609),(430,630),(433,655),(431,680),(424,697),(411,707),(396,711),(378,709.5),(361,704.5),(345,694),(332,679),(326,658),(327,636),(334,616),(347,600),(363,592)],
  (393,657,41,55),(399,653,27,39),((398.5,629,12,13),(622,628.5,12,13)))
EYES['own']=('6E3F1C','2E1808'); EYETOP[0]=.45; LIGHT.update(key=1000,fill=440,rim=1000,rimr=700,top=600); FURSET.update(streak=.20,pale=.15)
C=dict(fur='D8985C',fur2='D8985F',tan='FDD6A4',belly='FCD9B0',blush='F99E7C',nose='5A3227',ear='B87258')
_l=[(405,776),(409,778),(415,786),(425,797),(440,808),(458,816),(476,820),(492,818),(503,812),(508.5,807)]
LINES=[_l,[(1018-x,y) for x,y in _l[::-1]],[(508.7,768),(508.7,780),(508.7,794),(508.7,808)]]; ENDS=[(X(404),Z(777),-.8,.5),(X(613),Z(777),.8,.5)]; line='4A2512'; lineR=.022
BLUSH=[]
chin=.18; chinrow=(820,874); neck=(.40,.14)
BODYPTS=[(800,0,0,0),(815,.8,.8,.8),(840,1.25,1.15,1.25),(875,1.40,1.35,1.45),(930,1.55,1.55,1.65),(990,1.85,1.85,1.95),(1060,2.2,2.15,2.3),(1140,2.3,2.3,2.4),(1190,2.0,2,2),(1200,0,0,0)]
arm=[(380,.05,960,.45),(345,-.05,1010,.52),(320,-.2,1070,.52),(320,-.5,1130,.45)]
fitrows=(866,1024); fitinset=.04; noarms=True; skin=(1.05,1.15,1.2)
def shape(x,y,z):
    x=x+.03; g=lambda a,b,r,q,p=1.15:np.exp(-(((x-a)/r)**2+((z-Z(b))/q)**2)**p)
    m=.98*g(0,752,1.02,.66,1.25)+.26*g(0,700,.45,.45)
    for s in (-1,1): m=m+.10*g(s*.42,792,.36,.24)+.10*g(s*1.55,745,.6,.5)
    d,i=cKDTree(fine(pt(LINES[0]))).query(np.c_[-np.abs(x)-.03,z]); L=fine(pt(LINES[0])); below=z<L[i,1]; return m-below*ss(1.1,.8,np.abs(x))*.16*np.exp(-(d/.28)**2)
def colour(p,n=None):
    x,y,z=p.T; x=x+.03; fr=ss(.2,-.9,y); nz=field(p,2.2,5)*.05; q=np.hypot(x/1.75,(z-Z(790))/.95)+nz; t=ss(1.3,.45,q)*fr; o=lin(C['fur'])*np.ones((len(p),1)); o=o*(1-t[:,None])+lin(C['tan'])*t[:,None]
    for s in (-1,1): b=np.hypot((x-s*2.02)/.62,(z-Z(746))/.46); w=np.exp(-b**2*1.3)*fr*.85; o=o*(1-w[:,None])+lin(C['blush'])*w[:,None]
    return o
def comb(p,n):
    o=np.array([-.03,-3.6,Z(700)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True); b=ss(-.6,1.6,p[:,1])[:,None]; return v*(1-b)+b*np.array([0,.2,-1.])
def hair(p): x,y,z=p.T; return .085+.05*ss(-1.6,1.2,y)-.03*np.exp(-((x/1.2)**2+((z-Z(760))/.7)**2))*(y<0)
def bodycolour(p):
    x,y,z=p.T; q=np.abs(x+.03)/np.interp(-z,-Z(np.array([1024,960,900,860])),[1.12,1.02,.95,.9])+field(p,2.5,9)*.02 if False else np.abs(x+.0)/(1.0+.12*ss(Z(900),Z(1024),z))+field(p,2.5,9)*.02; t=(ss(1.10,.85,q)*(y<0))[:,None]; return lin(C['fur'])*(1-t)+lin(C['belly'])*t
def body_len(p): return np.full(len(p),.12)
def head_keep(p): return ~((np.hypot((p[:,0]+.03)/.46,(p[:,2]-Z(733))/.30)<1)&(p[:,1]<-2.5))
def own(c):
    smallnose(c,[696,698,703,712,724,737,750,761,769,773,775],[0,.27,.41,.51,.56,.54,.45,.31,.17,.07,0],[0,.16,.30,.40,.46,.46,.40,.30,.18,.08,0],(509,733),C['nose'],'85564A')
    bigear(c,(262,.80,362),46,(1.44,1.96),.62,C['ear'],C['fur2'])
HB=dict(BZ=-.33,BK=.385)
def headband(c,col='F26A12'):
    m=N('hb'); tc=m.n('TexCoord'); w=m.n('TexNoise',ins={'Vector':tc.outputs['Object'],'Scale':46,'Detail':2}); b=m.n('Bump',ins={'Strength':.45,'Distance':.018,'Height':w.outputs[0]}); m.bsdf(Base_Color=attr(m,'Col').outputs['Color'],Roughness=.85,Specular_IOR_Level=.12,Sheen_Weight=.05,Normal=b.outputs[0])
    P_,N_,W,o=band(c.HV,c.HF,HB['BZ'],HB['BK'],.52,.055,m.m,center=(-.02,0),lift=.02,edge=.45); 
    V=np.array([v.co for v in o.data.vertices]); d=bandd(V,HB['BZ'],HB['BK']); k=ss(.165,.150,np.abs(d-.02))[:,None]; vcol(o,'Col',lin(col)*(1-k)+lin('F6EFE8')*k)
def hkeep(p): return ~(np.abs(bandd(p,HB['BZ'],HB['BK']))<.49)
def hlen(p): return .45+.55*ss(.5,.8,np.abs(bandd(p,HB['BZ'],HB['BK'])))
eardx=20
WEAR=dict(headband=headband); WEARKEEP=dict(headband=hkeep); WEARLEN=dict(headband=hlen)
import wear
WEAR.update(bushhat=wear.bushhat,bandana=wear.rbandana); WEARKEEP.update(bushhat=wear.inside_hat(wear.BUS,3.2,-.06))
def build(**k): k.setdefault('wear',('headband',)); return animal.build(c,**k)
