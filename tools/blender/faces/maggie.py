"""Maggie, fitted to the original face picture and sheet."""
from animal import *
import animal,sys
c=sys.modules[__name__]; NAME='maggie'; MIDROW=600; FUR=.07; cx=-.01
HW=[(294,0),(298,.5),(310,.95),(333,1.38),(384,1.96),(435,2.34),(460,2.46),(500,2.60),(540,2.67),(580,2.73),(620,2.79),(660,2.83),(700,2.82),(740,2.77),(780,2.64),(815,2.42),(850,2.0),(880,1.4),(900,.7),(906,0)]
FD=[(294,0),(298,.5),(310,.95),(333,1.4),(384,1.95),(435,2.25),(500,2.45),(580,2.55),(660,2.58),(730,2.5),(780,2.32),(815,2.0),(850,1.6),(880,1.1),(900,.5),(906,0)]
BD=[(294,0),(298,.5),(310,.95),(333,1.4),(384,2.0),(435,2.35),(500,2.6),(580,2.7),(660,2.7),(730,2.6),(780,2.4),(815,2.1),(850,1.7),(880,1.1),(900,.5),(906,0)]
eyepair(505.3,[(346,496),(362,499),(378,507),(392,519),(403,537),(408,558),(409,580),(405,602),(397,620),(384,633),(368,639),(350,639),(332,636),(316,628),(303,613),(296,595),(293,572),(296,548),(304,527),(316,510),(330,500)],
  [(346,508),(362,507),(378,510),(391.5,521),(401.5,538),(406.5,558),(407.5,580),(403.5,601),(395.5,619),(383,631.5),(367,637.5),(350,637.5),(333,634.5),(318,626),(306,611),(299,594),(296.5,572),(300,550),(308,531),(319,517),(332,510)],
  (361,577,44.5,61.5),(367.5,575,30,42),((371.5,546.5,13.5,16),(644,546.5,14,16)))
EYES['own']=('6E4118','35200C'); EYETOP[0]=.10; LIGHT.update(key=1050,fill=450,rim=760,rimr=560,top=480,warm=.55); FURSET.update(streak=.58,pale=.22,spec=.18,rough=.5,dark=.80)
C=dict(fur='1D222F',white='FFF0E6',blush='FFB9A6',beak='F7B32B',low='D08F12',tip='121011')
chin=.55; chinrow=(790,850); neck=(.30,.16); skin=(1.,1.,1.)
BODYPTS=[(745,0,0,0),(762,1.7,1.2,1.4),(785,2.35,1.85,2.0),(815,2.5,2.25,2.4),(860,2.55,2.6,2.7),(920,2.75,2.85,2.9),(1000,2.85,3.05,3.1),(1100,2.85,3.0,3.2),(1180,2.4,2.5,2.6),(1200,0,0,0)]
arm=[(268,.35,885,.55),(228,.42,935,.66),(205,.5,1000,.74),(190,.6,1080,.76)]
fitrows=(812,1024); taper=(850,.10,60); fitinset=.08; crease=(.10,.07,.62,.42); n_head=480000
PATCH=[(365,435),(385,451),(397,474),(406,504),(411,540),(411,575),(407,600),(395,625),(370,642),(330,641),(295,626),(275,601),(267,570),(267,530),(274,495),(291,465),(315,445),(340,436)]
CHEEK=[(272,598),(296,616),(325,634),(345,642),(339,660),(333,690),(326,720),(324,745),(321,765),(303,781),(283,774),(262,747),(245,715),(236,680),(236,645),(244,615),(258,600)]
def shape(x,y,z):
    m=0*x
    for s in (-1,1): m=m+.16*np.exp(-(((x-s*2.0)/.55)**2+((z-Z(690))/.75)**2))
    return m-.05*np.exp(-((z-Z(570))/.5)**2)*np.exp(-((np.abs(x)-1.55)/.6)**2)
_l=pt(PATCH); _c=pt(CHEEK)
def colour(p,n=None):
    q=p.copy(); q[:,0]=-np.abs(q[:,0]+.065)-.065; w=np.maximum(inside(q,PATCH,.04,.018),inside(q,CHEEK,.06,.05,3)); o=lin(C['fur'])*(1-w[:,None])+lin(C['white'])*w[:,None]
    b=np.hypot((q[:,0]-X(276))/.46,(q[:,2]-Z(658))/.44); k=np.exp(-b**3)*.9*inside(q,CHEEK,.07); o=o*(1-k[:,None])+lin(C['blush'])*k[:,None]
    # the nape is white
    nw=ss(.7,1.2,p[:,1]-.45*(p[:,2]-Z(640))/1.)*ss(Z(560),Z(680),p[:,2]); return o*(1-nw[:,None])+lin(C['white'])*nw[:,None]
def comb(p,n):
    o=np.array([-.05,-3.2,Z(640)]); v=p-o; v/=np.linalg.norm(v,axis=1,keepdims=True); b=ss(-.4,1.4,p[:,1])[:,None]; low=ss(Z(660),Z(760),p[:,2])[:,None]; return v*(1-b)+b*np.array([0,.2,-1.])+low*np.array([0,0,-.8])
def hair(p):
    x,y,z=p.T; L=.26+.06*ss(-1.6,1.2,y); L=L*(1-.55*np.exp(-(((x+.06)/1.2)**2+((z-Z(630))/.8)**2))*(y<0)); L=L*(1+.9*ss(Z(800),Z(872),z)); q=p.copy(); q[:,0]=-np.abs(q[:,0]+.065)-.065; return L*(1-.58*np.maximum(inside(q,PATCH,.1),.8*inside(q,CHEEK,.1)))
def bodycolour(p):
    x,y,z=p.T; t,a,b=c._bp; d=np.minimum(a(p),b(p))-np.clip(t(p)*1.6,-3,3)+field(p,6,4)*.05; ax=np.abs(x+.06); ch=np.interp(z,Z(np.array([1024,900,860,830,800])),[2.62,2.52,2.46,2.40,2.30]); sidew=ss(-.05,.05,ax-ch+field(p,7,2)*.03+.9*ss(.0,1.0,y+.7)); wing=ss(.04,-.04,d)*ss(Z(1010),Z(985),z+.35*(ax-3)+field(p,6,1)*.05); w=np.clip(sidew*(1-wing),0,1); return lin(C['fur'])*(1-w[:,None])+lin(C['white'])*w[:,None]
def body_len(p): return .34-.20*ss(Z(860),Z(800),p[:,2])*ss(1.6,2.2,np.abs(p[:,0]))
def down(p,q): return np.array([0,-.1,-1.])+np.c_[p[:,0]*.42,p[:,1]*.1,np.zeros(len(p))]
def head_keep(p): x=(p[:,0]+.06)/1.0; return ~((np.hypot(x/.98,(p[:,2]-Z(655))/.50)<1)&(p[:,1]<-1.8))
def own(c):
    m=mat_plain('beak','',rough=.46,spec=.35,coat=0,bump=.06,scale=14,attrn='Col'); cx_=-.075
    def cu(V,t):
        x=np.abs(V[:,0]-cx_); g=lin(C['beak'])*np.ones((len(V),1)); r=np.exp(-(x/.13)**2)*ss(.62,.2,t); g=g*(1-.45*r[:,None])+lin('FFE08A')*.45*r[:,None]; g=g*(1-.35*ss(.5,1.05,x)*ss(.3,0,t))[:,None]
        k=(ss(1.06,.96,np.hypot(x/.285,(V[:,2]-Z(662))/.47))*ss(.40,.46,t))[:,None]; tip=lin(C['tip'])*(.45+.9*np.exp(-(x/.05)**2)*ss(1,.8,t))[:,None]; g=g*(1-k)+tip*k
        for s in (-1,1): e=np.hypot((V[:,0]-X(505+s*42))/.035,(V[:,2]-Z(612))/.06); g=g*(1-.85*ss(1.2,.6,e)*(t<.5))[:,None]
        return g
    mandible('beak_up',[0,.2,.38,.60,.80,.93,1.],[-2.05,-2.55,-3.0,-3.6,-4.15,-4.5,-4.62],[1.06,.92,.68,.40,.26,.15,.03],[554,570,588,615,650,680,697],[654,660,668,681,695,703,705],[1.95,1.9,1.85,1.8,1.9,2,2],m,cu,cx=cx_,bell=.4)
    lo=lambda V,t:lin(C['low'])*(1-.35*ss(Z(700),Z(718),V[:,2]))[:,None]*np.ones((len(V),1))
    mandible('beak_low',[0,.25,.5,.75,1.],[-2.0,-2.5,-3.05,-3.6,-4.05],[.99,.84,.58,.32,.02],[716,719,716,708,700],[657,662,672,684,696],2.0,m,lo,cx=cx_,upper=False)
    gape(c,[-2.05,-2.55,-3.0,-3.6,-4.15,-4.5,-4.62],[1.06,.92,.68,.40,.26,.15,.03],[654,660,668,681,695,703,705],cx_,r=.02,col='5A3408')
BE=dict(at=(-.02,.0,1.20),side=-21,back=-12)
def bframe():
    a,b=math.radians(BE['side']),math.radians(BE['back']); Ry=np.array([[math.cos(a),0,-math.sin(a)],[0,1,0],[math.sin(a),0,math.cos(a)]]); Rx=np.array([[1,0,0],[0,math.cos(b),-math.sin(b)],[0,math.sin(b),math.cos(b)]]); return Rx @ Ry,np.array(BE['at'])
def beret(c,col='A01A17'):
    prof=np.array([(1e-4,1.86),(.6,1.84),(1.3,1.76),(2.0,1.56),(2.6,1.22),(2.90,.86),(2.95,.56),(2.78,.34),(2.35,.24),(1.88,.20),(1.80,.12),(1.79,-.02),(1.77,-.12),(1.70,-.15),(1.62,-.08),(1.60,.1)]); prof[:,0]=np.where((prof[:,0]>1.9)&(prof[:,1]>.2),1.9+(prof[:,0]-1.9)*.80,prof[:,0]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]; t=np.linspace(0,d[-1],200); pr=smoothline(np.c_[np.interp(t,d,prof[:,0]),np.interp(t,d,prof[:,1])],10); pr[0,0]=1e-4
    k=260; a=np.linspace(0,2*np.pi,k,endpoint=False); V=np.stack([np.outer(pr[:,0],np.cos(a)),np.outer(pr[:,0],np.sin(a)),np.repeat(pr[:,1:2],k,1)],-1); up=ss(.12,.7,V[...,2]); r=np.hypot(V[...,0],V[...,1]); V[...,0]+=.24*up; V[...,2]+=up*(.055*np.sin(5*a+.4)+.04*np.sin(8*a))[None]*ss(1.2,2.5,r)*ss(1.9,1.0,V[...,2]); V[...,2]-=.10*np.exp(-((r-.9)/.5)**2)*np.cos(a-.6)[None]*up
    seam=np.exp(-((pr[:,1]-.10)/.03)**2)*(pr[:,0]>1.7); I=np.arange(len(pr)*k).reshape(-1,k); F=np.stack([I[:-1],np.roll(I[:-1],-1,1),np.roll(I[1:],-1,1),I[1:]],-1).reshape(-1,4); R,o=bframe(); m=felt('beret',44,.12); cl=lin(col)*(1-.6*np.repeat(seam,k))[:,None]; vcol(mesh('beret',V.reshape(-1,3) @ R.T+o,F,m),'Col',cl)
    s=np.linspace(0,1,20)[:,None]; L=np.array([.30,0,1.80])+s*np.array([.06,0,.62])+s**2*np.array([.26,0,.02]); r=.10+.05*s[:,0]**2; r[-2:]*=[.85,.45]; ob=tubeline('stem',L @ R.T+o,r,m,res=14); vcol(ob,'Col',np.tile(lin(col)*.8,(len(ob.data.vertices),1)))
def bkeep(p): R,o=bframe(); q=(p-o) @ R; return ~(q[:,2]>-.10)
def blen(p): R,o=bframe(); q=(p-o) @ R; return .35+.65*ss(-.12,-.5,q[:,2])
WEAR=dict(beret=beret); WEARKEEP=dict(beret=bkeep); WEARLEN=dict(beret=blen)
import wear
WEAR.update(paperhat=wear.paperhat,scarf=wear.scarf); WEARKEEP.update(paperhat=wear.inside_hat(wear.PAP,2.75,-.22))
def build(**k): k.setdefault('wear',('beret',)); return animal.build(c,**k)
