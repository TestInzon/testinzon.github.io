"""Wally, fitted to the front view of the owner's sheet of December 27 (x 589..859, y 63..333 of the sheet, 3.79 times as large)."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='wally'; MIDROW=610; nosesoft=10; FUR=.035; cx=.0
HW=[(344,0),(346,.35),(352,.72),(362,1.02),(380,1.33),(400,1.56),(420,1.73),(440,1.86),(460,1.96),(480,2.05),(500,2.12),(520,2.18),(540,2.24),(560,2.28),(580,2.32),(600,2.375),(620,2.44),(640,2.50),(660,2.545),(680,2.55),(700,2.515),(720,2.43),(740,2.285),(760,2.09),(780,1.82),(797,1.46),(810,1.08),(818,.68),(823,0)]
FD=[(344,0),(346,.35),(352,.72),(370,1.02),(400,1.25),(440,1.6),(480,1.87),(520,2.01),(560,2.10),(600,2.18),(640,2.2),(680,2.18),(720,2.1),(760,1.9),(790,1.55),(808,1.15),(818,.7),(823,0)]
BD=[(344,0),(346,.35),(352,.72),(370,1.02),(400,1.33),(440,1.63),(480,1.91),(520,2.06),(560,2.13),(600,2.15),(640,2.09),(680,1.96),(720,1.73),(760,1.45),(790,1.15),(808,.85),(818,.5),(823,0)]
nf=2.0; nb=2.05
eyepair(512,[(386,530),(400,532),(413,540),(423,552),(431,570),(436,590),(437,608),(434,625),(427,640),(417,649),(404,654),(390,655),(374,652),(358,645),(345,633),(335,615),(331,595),(332,575),(339,557),(351,542),(367,533)],
  [(386,541),(398,543),(409,549),(419,560),(427,576),(431,594),(431,611),(428,627),(421,640),(411,648),(398,653),(383,653),(368,649),(353,640),(342,628),(336,612),(334,596),(337,579),(344,565),(355,553),(369,544)],
  (395.5,601,39.5,53),(399.5,604.5,21.5,29.5),((403.5,577,12,13),(615.5,577,11.5,13)))
EYES['own']=('6A3C1A','2A1507'); EYETOP[0]=.45; LIGHT.update(key=1000,fill=440,rim=1000,rimr=700,top=600); FURSET.update(streak=.26,pale=.12)
C=dict(fur='DE8248',tan='FCD8AC',belly='FDDDB8',blush='FF9C84',nose='4C2C20',ear='CE7852')
_l=[(413,714),(417,722),(424,732),(433,743),(446,753),(462,760),(478,763),(494,761),(505,757),(512,751)]
LINES=[_l,[(1024-x,y) for x,y in _l[::-1]],[(512.5,716),(512,728),(512,740),(512,752)]]; ENDS=[(X(411),Z(714),-.8,.5),(X(613),Z(714),.8,.5)]; line='5A2E16'; lineR=.022
BROW=([(352,484),(361,471),(373,461),(387,455),(402,455),(415,459)],[(673,486),(664,473),(652,463),(638,456),(622,455),(609,459)]); browcol='6E3014'; browR=.052
chin=.22; chinrow=(780,824); neck=(.46,.12); skin=(1.05,1.15,1.2)
BODYPTS=[(745,0,0,0),(765,.7,.25,.7),(790,1.2,.45,1.15),(820,1.38,.72,1.3),(845,1.46,1.05,1.4),(880,1.58,1.42,1.5),(940,1.72,1.75,1.7),(1020,1.9,1.95,1.9),(1100,2.0,2.05,2.0),(1180,1.8,1.9,1.8),(1200,0,0,0)]
arm=[(398,.05,880,.42),(352,-.02,935,.50),(320,-.10,1010,.52),(308,-.25,1090,.52)]
fitrows=(806,1024); fitinset=.05
def shape(x,y,z):
    g=lambda a,b,r,q,p=1.15:np.exp(-(((x-a)/r)**2+((z-Z(b))/q)**2)**p)
    m=.74*g(0,712,1.00,.60,1.25)+.30*g(0,650,.42,.46)
    for s in (-1,1): m=m+.12*g(s*.42,735,.38,.22)+.12*g(s*1.75,690,.55,.45)
    d,i=cKDTree(fine(pt(LINES[0]))).query(np.c_[-np.abs(x),z]); L=fine(pt(LINES[0])); below=z<L[i,1]; return m-below*ss(1.15,.8,np.abs(x))*.16*np.exp(-(d/.28)**2)
def colour(p,n=None):
    x,y,z=p.T; x=np.abs(x)*100+field(p,3,5)*3; fr=ss(.5,-.3,y); py=512-z*100+field(p,3,8)*3
    top=np.interp(x,[0,30,50,70,100,135,165,185,205,230,250],[640,644,652,660,664,660,650,641,640,652,684]); side=np.interp(py,[640,680,720,745,770,800],[236,240,232,212,176,140])
    t=ss(-9,9,py-top)*ss(10,-10,x-side)*fr; o=lin(C['fur'])*np.ones((len(p),1)); o=o*(1-t[:,None])+lin(C['tan'])*t[:,None]
    for s in (-1,1): b=np.hypot((p[:,0]-s*1.93)/.50,(z-Z(688))/.40); w=np.exp(-b**4)*fr*.85*t; o=o*(1-w[:,None])+lin(C['blush'])*w[:,None]
    return o
def comb(p,n):
    o=np.array([-.03,-3.6,Z(655)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True); b=ss(-.6,1.6,p[:,1])[:,None]; return v*(1-b)+b*np.array([0,.2,-1.])+.18*np.c_[field(p,3,31),field(p,3,32),field(p,3,33)]
def hair(p): x,y,z=p.T; return .10+.05*ss(-1.6,1.2,y)-.03*np.exp(-((x/1.2)**2+((z-Z(705))/.7)**2))*(y<0)
def bodycolour(p):
    x,y,z=p.T; q=np.abs(x)/np.interp(z,Z(np.array([1040,960,880,830])),[1.46,1.21,1.02,.95])+field(p,2.5,9)*.02; t=(ss(1.08,.90,q)*(y<0))[:,None]; return lin(C['fur'])*(1-t)+lin(C['belly'])*t
def body_len(p): return np.full(len(p),.15)
def head_keep(p): return ~((np.hypot((p[:,0])/.40,(p[:,2]-Z(680))/.30)<1)&(p[:,1]<-2.2))
EAR=[(233,99),(214,103),(198,118),(188,142),(183,175),(185,215),(190,258),(200,300),(214,336),(234,372),(262,408),(292,432),(330,450),(372,432),(420,372),(424,352),(418,318),(402,282),(374,232),(342,186),(306,146),(270,115),(250,103)]
BOWL=[(228,117),(212,126),(200,150),(197,185),(200,225),(207,265),(220,305),(238,345),(262,380),(292,405),(322,420),(343,418),(350,400),(349,350),(343,300),(331,250),(312,200),(289,160),(266,132),(246,119)]
def ears(c):
    """tall oval ears: drawn as on the sheet, a soft edge all round, a bowl that opens to the outside, the ear's back seen on the inner side"""
    hf=c._hf
    for s in (-1,1):
        O,B=[closed(pt([(1024-x,y) for x,y in L] if s>0 else L)) for L in (EAR,BOWL)]; ce=pt([(270,275)])[0]*np.array([-s,1.]); n=120; k=len(O); r=np.linspace(0,1,n)[1:]
        q=np.r_[ce[None],(ce+r[:,None,None]*(O-ce)[None]).reshape(-1,2)]; do=-sdist(q,O); db=-sdist(q,B); do=np.clip(do if np.median(do)>0 else -do,0,9); db=db if np.median(db)>0 else -db
        rim=.30*np.sqrt(np.clip(1-(1-np.clip(do/.34,0,1))**2,0,1)); lip=.07*np.exp(-(db/.07)**2); hollow=.42*(1-(1-np.clip(db/.85,0,1))**2)
        lean=(q[:,1]-ce[1])*.10; med=ss(.2,1.2,(q[:,0]-ce[0])*-s)*.35; y=.55-rim-lip+hollow+lean+med*0
        V=np.stack([q[:,0],y,q[:,1]],1); I=np.arange((n-1)*k).reshape(n-1,k)+1; Q=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); F0=np.array([[0,1+(j+1)%k,1+j,0] for j in range(k)])
        # the bowl gets deeper in colour towards the inner side and the tip
        inn=ss(-.015,.035,db); lat=((q[:,0]-ce[0])*s+.15*(q[:,1]-ce[1]))/.8; dp=ss(-.75,.35,lat)*ss(1.75,.7,q[:,1]-ce[1]); e=lin(C['ear'])*(.50+.56*dp)[:,None]*(np.array([1,.80,.70])*(1-dp[:,None])+dp[:,None]); col=e*inn[:,None]+lin(C['fur'])*.85*(1-inn[:,None])
        m=bpy.data.meshes.new('ear'); m.from_pydata(V.tolist(),[],[[0,1+(j+1)%k,1+j] for j in range(k)]+Q.tolist()); m.shade_smooth(); ob=bpy.data.objects.new('ear',m); bpy.context.scene.collection.objects.link(ob); m.materials.append(c.ms); vcol(ob,'Col',col)
        tr=cKDTree(q); IN=lambda p,tr=tr,inn=inn:inn[tr.query(p[:,[0,2]])[1]]; E_=lambda p,q_=None,tr=tr,e=e:e[tr.query(p[:,[0,2]])[1]]; up=np.array([s*.35,-.1,1.]); F=np.r_[Q]
        flip=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])[:,1].mean()>0; F=F[:,::-1] if flip else F; nv=len(V); V=np.r_[V,np.c_[V[:,0],np.full(nv,3.),V[:,2]]]; F=np.r_[F,F[:,::-1]+nv]   # a plain back, so that front is front
        fur('fur_ear',V,F,c.n(180000),lambda p,q_,up=up:np.tile(up,(len(p),1)),lambda p:np.full(len(p),.09),lambda p,q_:lin(C['fur'])*np.ones((len(p),1)),c.mf,lambda p,IN=IN:(p[:,1]<2.5)&(hf(p)>-.05)&(IN(p)<.5),seed=3+s)
        fur('fuzz_ear',V,F,c.n(100000),lambda p,q_,up=up:np.tile(up,(len(p),1)),lambda p:np.full(len(p),.032),E_,c.mf,lambda p,IN=IN:(p[:,1]<2.5)&(hf(p)>0)&(IN(p)>=.5),seed=9+s,rad=.005)
def own(c):
    smallnose(c,[641,643,648,656,666,676,687,697,706,713,718,721],[0,.24,.38,.47,.51,.515,.47,.38,.27,.16,.08,0],[0,.14,.26,.37,.44,.46,.43,.36,.27,.17,.09,0],(512.5,678),C['nose'],'7A5444')
    y0=c.surf(np.array([X(486)]),np.array([Z(692)]))[0]; 
    for s in (-1,1): c.nostril=spheres_at(c,s)
    ears(c)
def spheres_at(c,s):
    N=[o for o in bpy.data.objects if o.name.startswith('nose')][0]; V=np.array([v.co for v in N.data.vertices]); x0,z0=X(512.5+s*27),Z(692); d=np.hypot(V[:,0]-x0,V[:,2]-z0)+(V[:,1]>V[:,1].mean())*9; w=np.exp(-((V[:,0]-x0+(V[:,2]-z0)*s*.35)/.105)**2-((V[:,2]-z0)/.075)**2)*(V[:,1]<V[:,1].mean())
    a=N.data.color_attributes['Col'] if 'Col' in N.data.color_attributes else None
    for i,v in enumerate(N.data.vertices): v.co.y+=.12*w[i]
    if a:
        for i in range(len(a.data)):
            j=i if a.domain=='POINT' else N.data.loops[i].vertex_index; k=1-.88*min(1,w[j]*1.5); q=a.data[i].color; a.data[i].color=(q[0]*k,q[1]*k,q[2]*k,q[3])
def wattle(c,col='FFC818'):
    m=mat_plain('wattle','',rough=.75,spec=.15,attrn='Col'); L=mat_plain('wleaf','',rough=.5,spec=.3,bump=.2,scale=30,attrn='Col')
    for (a,b,r,yy) in ((677,378,.42,-1.05),(727,384,.29,-.80),(714,434,.355,-1.30)): pompom('ball',(X(a),yy,Z(b)),r,col,'C47E08',n=int(620*(r/.4)**1.6),size=.048,mat=m)
    for a,b,w,nn in (((640,378),(572,272),.165,(.2,-1,.3)),((700,346),(752,294),.115,(-.2,-1,.2)),((738,432),(827,461),.135,(.1,-1,.5)),((722,462),(796,544),.165,(.25,-1,.1))): blade('wleaf',(X(a[0]),-.75,Z(a[1])),(X(b[0]),-.70 if b[1]<400 else -1.05,Z(b[1])),w,nn,'5F6E1E','93A03C',mat=L)
WEAR=dict(wattle=wattle); WEARKEEP={}; WEARLEN={}
import wear
WEAR.update(bottlebrush=wear.bottlebrush,daisy=wear.daisy)
def build(**k): k.setdefault('wear',('wattle',)); return animal.build(c,**k)
