"""Kiki, fitted to the original face picture and sheet."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='kiki'; MIDROW=600; FUR=.045; cx=-.02
HW=[(312,0),(316,.5),(333,1.13),(384,1.84),(435,2.26),(480,2.45),(520,2.53),(560,2.57),(600,2.62),(640,2.73),(680,2.785),(710,2.79),(740,2.71),(760,2.60),(780,2.42),(800,2.12),(820,1.6),(835,.9),(842,0)]
FD=[(312,0),(316,.5),(333,1.1),(384,1.75),(435,2.12),(500,2.35),(600,2.45),(690,2.5),(750,2.4),(785,2.1),(815,1.55),(833,.9),(842,0)]
BD=[(312,0),(316,.5),(333,1.1),(384,1.8),(435,2.15),(500,2.4),(600,2.5),(690,2.45),(750,2.3),(785,1.95),(815,1.45),(833,.8),(842,0)]
eyepair(509,[(366,508),(382,511),(396,519),(407,533),(414,553),(417,575),(415,597),(408,615),(397,629),(382,637),(366,639),(350,637),(335,629),(322,614),(314,597),(311,577),(313,557),(319,538),(330,522),(346,512)],
  [(366,517),(380,518),(393,524),(404,536),(412,554),(415,576),(413,597),(406,614),(395,628),(381,636),(366,638),(350,636),(336,627),(324,613),(317,596),(315,577),(318,558),(325,541),(336,527),(350,519)],
  (376,582,40.5,56),(379,581,28,40),((383.5,554,11.5,14.5),(633.5,555,11.5,14.5)))
EYES['own']=('6E4118','35200C'); EYETOP[0]=.10; LIGHT.update(key=950,fill=470,rim=650,rimr=450,top=240,warm=.35); FURSET.update(streak=.30,pale=.4)
C=dict(fur='FFF5EA',brown='A85A28',blush='FFB0A2',beak='413B39',low='3A3432',crest='F6EAD6',tip='E8CDA4')
chin=.12; chinrow=(780,835); neck=(.34,.14); skin=(1.03,1.12,1.2); n_head=480000
BODYPTS=[(765,0,0,0),(785,1.5,1.3,1.3),(805,2.1,1.85,1.8),(850,2.35,2.25,2.2),(920,2.47,2.5,2.4),(1010,2.50,2.65,2.5),(1100,2.45,2.6,2.5),(1180,2.0,2.1,2),(1200,0,0,0)]
arm=[(268,.25,842,.32),(232,.22,890,.44),(212,.15,970,.53),(205,.1,1070,.54)]
fitrows=(815,1024); fitinset=.07; taper=(850,.20,60); crease=(.14,.05,.26,.30)
def shape(x,y,z):
    m=0*x
    for s in (-1,1): m=m+.18*np.exp(-(((x-s*1.95)/.7)**2+((z-Z(690))/.65)**2))
    return m-.06*np.exp(-((z-Z(560))/.45)**2)*np.exp(-((np.abs(x)-1.5)/.6)**2)+.12*np.exp(-((x/1.4)**2+((z-Z(690))/.8)**2))
def colour(p,n=None):
    x,y,z=p.T; ax=np.abs(x+.03); o=lin(C['fur'])*np.ones((len(p),1)); yy=y+2.0; mid=Z(577)-.13*np.clip(yy,0,5)+field(p,5,4)*.012; hw=.235+.03*np.clip(yy,0,4); w=ss(.085,-.075,np.abs(z-mid)-hw+field(p,14,3)*.035)*ss(1.85,2.0,np.where(y<0,ax,9)); o=o*(1-w[:,None])+lin(C['brown'])*w[:,None]
    for s in (-1,1): e=np.hypot((x+.03-s*2.155)/.385,(z-Z(666))/.41); w=ss(1.06,.97,e)*(y<0); o=o*(1-w[:,None])+lin(C['blush'])*w[:,None]
    return o
def comb(p,n):
    o=np.array([-.03,-3.0,Z(620)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True); b=ss(-.6,1.4,p[:,1])[:,None]; return v*(1-b)+b*np.array([0,.3,-1.])+ss(Z(640),Z(760),p[:,2])[:,None]*np.array([0,0,-.6])
def hair(p): x,y,z=p.T; return .19+.05*ss(-1.6,1.2,y)-.05*np.exp(-((x/1.6)**2+((z-Z(650))/.8)**2))*(y<0)+.16*ss(Z(770),Z(832),z)
def wingw(p): t,a,b=c._bp; return ss(.05,-.05,np.minimum(a(p),b(p))-np.clip(t(p)*1.6,-3,3)+field(p,5,2)*.02)
def bodycolour(p): w=np.maximum(wingw(p),ss(.6,1.0,p[:,1])); return lin(C['fur'])*(1-w[:,None])+lin(C['brown'])*w[:,None]
def body_len(p): return (.17+.06*wingw(p))*(1-.45*ss(Z(860),Z(810),p[:,2]))
def head_keep(p): return ~((np.abs(p[:,0]+.03)<1.28)&(np.abs(p[:,2]-Z(668))<.55*(1-np.abs(p[:,0]+.03)/1.36)**.8)&(p[:,1]<-1.8))
def own(c):
    m=mat_plain('beak','',rough=.5,spec=.32,coat=0,bump=.42,scale=17,attrn='Col'); cx_=-.03
    def cu(V,t):
        x=np.abs(V[:,0]-cx_); g=lin(C['beak'])*np.ones((len(V),1)); g=g*(1+.35*np.exp(-(x/.08)**2)*ss(.55,.8,t))[:,None]*(1-.35*ss(.6,1.3,x))[:,None]; st=.10*np.sin(V[:,0]*9+np.sin(V[:,2]*15)*.8+np.abs(V[:,2])*42)*ss(.8,.2,t); g=g*(1+st)[:,None]
        for s in (-1,1): dx,dz=V[:,0]-X(509+s*49),V[:,2]-Z(612); e=np.hypot((dx*math.cos(.45)-s*dz*math.sin(.45))/.075,(dz*math.cos(.45)+s*dx*math.sin(.45))/.035); g=g*(1-.93*ss(1.25,.7,e)*(t<.6))[:,None]
        ln=np.exp(-((V[:,2]-(Z(585)-.10*(x/.35)**2))/.012)**2)*(x<.32)*(t<.4); return g*(1+.9*ln)[:,None]
    mandible('beak_up',[0,.17,.36,.58,.78,.93,1.],[-1.95,-2.4,-2.9,-3.5,-4.05,-4.42,-4.52],[1.36,1.20,.96,.66,.42,.22,.03],[560,568,582,608,652,700,728],[664,682,701,714,723,737,744],[1.75,1.75,1.7,1.6,1.6,1.8,2],m,cu,cx=cx_,bell=.32)
    lo=lambda V,t:lin(C['low'])*(1-.25*ss(Z(735),Z(768),V[:,2]))[:,None]*np.ones((len(V),1))
    mandible('beak_low',[0,.25,.5,.75,1.],[-1.95,-2.5,-3.1,-3.75,-4.3],[1.29,1.05,.72,.40,.03],[764,770,767,757,744],[670,690,707,721,742],1.7,m,lo,cx=cx_,upper=False)
    gape(c,[-1.95,-2.4,-2.9,-3.5,-4.05,-4.42,-4.52],[1.36,1.20,.96,.66,.42,.22,.03],[664,682,701,714,723,737,744],cx_,r=.02)
    f=mat_plain('crest','',rough=.62,spec=.2,bump=.10,scale=14,attrn='Col')
    for b,t,w in (((0,-1.15,1.30),(.05,-.15,3.04),.40),((-.36,-1.05,1.25),(-.86,.0,2.48),.33),((.36,-1.05,1.25),(.80,.05,2.60),.33),((-.68,-.85,1.25),(-1.16,.1,1.86),.24),((.68,-.85,1.25),(1.16,.1,2.05),.25),((-.10,.15,1.72),(-.12,1.05,2.75),.38),((.12,.9,1.5),(.12,1.95,2.25),.38),((-.05,1.4,1.1),(-.05,2.55,1.55),.34),((.05,1.8,.6),(.05,2.80,.75),.28)): petal('crest',b,t,w,.42,(0,-1,.5) if t[1]<1 else (0,.2,1),C['crest'],C['tip'],mat=f,bend=.10,full=.50,point=.72)
    w=mat_plain('wingf','',rough=.7,spec=.15,bump=.25,scale=14,attrn='Col'); ax=512+100*c.cx
    for s in (-1,1):
        for k,(a,b,a2,b2,wd,yy) in enumerate(((235,895,218,1035,.29,-.44),(203,885,176,1030,.30,-.40),(262,915,252,1050,.26,-.40),(222,975,205,1100,.28,-.50),(185,985,165,1110,.27,-.40),(252,990,240,1120,.26,-.46))):
            h=lambda v:X(v) if s<0 else X(2*ax-v); petal('wingf',(h(a),yy+.12,Z(b)),(h(a2),yy-.06,Z(b2)),wd,.30,(s*.35,-1,.15),'97501F','A65C28',mat=w,bend=.03,full=.6,groove=.15,point=.45)
COL=dict(BZ=-3.02,BK=-.15)
def ribbon(c,col='BE1E18'): return band(c.BV,c.BF,COL['BZ'],COL['BK'],.13,.035,felt('ribbon',30,.05),center=(-.02,0),lift=.05,name='ribbon')
def bowtie(c,col='D62A1B'):
    P_,N_,W,o=ribbon(c); vcol(o,'Col',np.tile(lin(col)*.8,(len(o.data.vertices),1))); m=felt('bow',34,.05); y0=P_[0][1]-.38; dots=[(409,809),(459,831),(425,859),(457,890),(406,902),(384,851),(612,811),(566,831),(592,862),(560,890),(610,905),(629,845),(507,850),(506,886)]
    def cl(V):
        d=np.min([np.hypot((V[:,0]-X(a))/.088,(V[:,2]-Z(b))/.10) for a,b in dots],axis=0); k=(ss(1.08,.95,d)*(V[:,1]<y0+.12))[:,None]; return lin(col)*(1-k)+lin('F6D3C4')*k
    for s in (-1,1):
        n,q=70,90; u=np.linspace(0,1,n); a=np.linspace(0,2*np.pi,q,endpoint=False); R=[]
        for i,t in enumerate(u):
            e=math.sqrt(max(0,1-max(0,(t-.80)/.20)**2)); h=np.interp(t,[0,.12,.45,.8,1],[.21,.24,.42,.60,.60])*(.25+.75*e if t>.8 else 1); th=np.interp(t,[0,.2,.6,1],[.13,.20,.27,.20])*(.05+.95*e); zc=-.02*t; pl=1+.16*np.cos(np.sin(a)*9)*np.exp(-t*4); x=s*(.18+1.08*t); R.append(np.stack([np.full(q,x-.03)-s*.05*np.cos(a*2)*ss(.6,1,t),y0-np.cos(a)*th*pl,Z(861)+zc+np.sin(a)*h],1))
        o,V,F=loft('bow',R,m); vcol(o,'Col',cl(V)*(1-.45*np.exp(-np.abs(V[:,0]+.03)/.22))[:,None])
        L=np.array(R[-1]); 
    D,F=cubesphere(30); g=np.sign(D)*np.abs(D)**.55; V=np.c_[g[:,0]*.275,g[:,1]*.24,g[:,2]*.275]+np.array([-.02,y0-.10,Z(860)]); vcol(mesh('knot',V,F,m),'Col',cl(V))
def ckeep(p): return ~((np.abs(bandd(p,COL['BZ'],COL['BK']))<.11)&(p[:,2]<Z(770)))
WEAR=dict(bowtie=bowtie); WEARKEEP=dict(bowtie=ckeep); WEARLEN={}
import wear
WEAR.update(flyscarf=wear.flyscarf,bell=wear.bell); WEARKEEP.update(bell=ckeep)
def build(**k): k.setdefault('wear',('bowtie',)); return animal.build(c,**k)
