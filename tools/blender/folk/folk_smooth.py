"""folk_smooth.py OUT NAME... : the villagers without fur: an old pelican who skippers a ferry, and a frilled lizard. Each is one smooth shape (a formula made into a skin), on bones with the names
the ten characters have, so characters3d.js moves them (loadFolk). A face has one mouth: the pelican's bill is one bill, cut in two along its smile, that shows one line when it is shut; the
lizard's smile is drawn on its face as the ten have it. Writes OUT/<name>.glb(.gz), OUT/<name>-lite.glb(.gz) and their pictures"""
import bpy,sys,os,json,struct,gzip,math,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
from scipy import ndimage as ni
from scipy.interpolate import CubicSpline
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE+'/../quokka',HERE+'/../wear']
from skin import lay,sst,H
from surfnets import surfnets
D=math.pi/180; nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def ell(p,c,r): q=(p-np.array(c))/np.array(r); l=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/np.array(r),axis=-1); return l*(l-1)/np.maximum(g,1e-9)
def melt(k,*d):      # k below 0: what they share, with a soft edge
    if k<0: return -melt(-k,*[-e for e in d])
    a=d[0]
    for b in d[1:]: h=np.clip(.5+.5*(b-a)/k,0,1); a=b*(1-h)+a*h-k*h*(1-h)
    return a
def rod(p,L,R):
    L=np.array(L,float); R=np.array(R,float); o=np.full(len(p),9.)
    for a,b,r,s in zip(L[:-1],L[1:],R[:-1],R[1:]): t=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1); o=np.minimum(o,np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)-(r+(s-r)*t))
    return o
def chain(P,n): P=np.array(P,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return CubicSpline(t,P)(np.linspace(0,t[-1],n))
def mir(p): q=p.copy(); q[:,0]=np.abs(q[:,0]); return q
def swing(p,c,a): q=p-np.array(c); s,k=math.sin(a),math.cos(a); return np.stack([q[:,0],q[:,1]*k-q[:,2]*s,q[:,1]*s+q[:,2]*k],1)      # turned about x round c
ip=np.interp
# ================= the pelican
class Pelican:
    id='pelican'; name='Pelican'; height=1.36; kind='wings'
    HC=np.array([0,1.030,.030]); EYE=dict(x=.128,y=1.062)
    ARM=[(.262,.620,-.010),(.318,.520,.000),(.336,.410,.005),(.326,.300,.010)]; AN=nrm(np.array([1.,.26,.0])); HIP=(.135,.22,.0)
    BONES=dict(root=(None,(0,0,0)),hips=('root',(0,.26,-.04)),chest=('hips',(0,.48,.0)),neck=('chest',(0,.68,.03)),head=('neck',(0,.830,.030)),jaw=('head',(0,.975,.215)),
      legL=('hips',HIP),legR=('hips',None),footL=('legL',(.150,.055,.02)),footR=('legR',None),armL=('chest',ARM[0]),armR=('chest',None),foreL=('armL',ARM[1]),foreR=('armR',None),handL=('foreL',ARM[2]),handR=('foreR',None),tail1=('hips',(0,.32,-.32)))
    def parts(s,q):
        yield 'body',0,s.body,(-.40,.08,-.62),(.40,1.38,.45),.0115 if q else .019,.13 if q else .14
        for g in(1,-1): yield 'leg',g,s.leg,(.0,.0,-.12),(.32,.32,.30),.0100 if q else .0145,.13 if q else .10
        for g in(1,-1): yield 'arm',g,s.arm,(.16,.20,-.18),(.46,.76,.18),.0115 if q else .018,.16 if q else .13
        yield 'up',0,lambda p:s.bill(p,0),(-.16,.62,.12),(.16,1.08,.84),.0062 if q else .0095,.15 if q else .13
        yield 'low',0,lambda p:s.bill(p,1),(-.18,.50,.10),(.18,1.06,.72),.0068 if q else .0100,.15 if q else .13
    def body(s,p):
        q=mir(p); r=swing(q,(0,.415,-.045),-.12); t=ell(r,(0,0,0),(.315,.305,.335)); t=melt(.10,t,ell(q,(0,.275,-.02),(.270,.190,.240))); t=melt(.09,t,ell(q,(0,.345,-.375),(.120,.060,.150)))
        t=melt(.16,t,rod(p,[(0,.56,.02),(0,.74,.045),(0,.92,.03)],[.215,.165,.150])); hd=melt(.09,ell(q,s.HC,(.248,.232,.240)),ell(q,s.HC+[.090,-.075,.055],(.155,.130,.160)))
        for L,R in (([(0,1.030,-.180),(0,1.035,-.250),(0,.990,-.325)],(.052,.040,.012)),([(0,.950,-.170),(0,.930,-.235),(0,.875,-.290)],(.048,.034,.011))): hd=melt(.030,hd,rod(p,chain(L,10),ip(np.linspace(0,1,10),[0,.5,1],R)))      # a soft tuft, blown back by many years of wind
        return melt(.07,t,hd)
    def leg(s,p):
        d=rod(p,[(.140,.26,.0),(.146,.13,.005),(.150,.050,.010)],[.062,.042,.040]); web=ell(p,(.158,.030,.115),(.125,.030,.130))
        for a in(-27,0,27): c,k=math.cos(a*D),math.sin(a*D); web=melt(.018,web,rod(p,[(.152,.040,.02),(.152+k*.21,.030,.02+c*.21)],[.036,.027]))
        return np.maximum(melt(.03,d,web,rod(p,[(.150,.045,.0),(.150,.034,-.055)],[.036,.028])),-p[:,1]+.002)
    def bend(s,p):      # along the bill: t from the face to the tip, up/down from its line
        o=np.array([0,.985,.185]); d=nrm(np.array([0,-.50,.87])); u=np.array([0,.87,.50]); v=p-o; return v@d,v@u,v[:,0]
    def bill(s,p,low):
        """one bill: the upper half is a long slim lid with a small nail at the tip, the lower one the pouch, a little narrower, tucked under. They meet in one smiling line"""
        t,h,x=s.bend(p); L=.470; w=ip(t,[-.12,.0,.10,.27,.39,.445,.475],[.122,.126,.112,.080,.072,.054,.014]); hi=ip(t,[-.12,0,.12,.32,.47],[.084,.080,.050,.030,.024]); cut=h-(-.018+1.5*x**2*np.exp(-np.maximum(t,0)/.10)+.028*np.exp(-np.maximum(t,0)/.09))
        over=(np.sqrt((x/w)**2+(np.maximum(h+.018,0)/hi)**2+(np.minimum(h+.018,0)/.030)**2+1e-9)-1)*np.minimum(w,hi)*.8; over=np.maximum(over,np.maximum(t-L,-.13-t)); nail=ell(np.stack([x,h,t],1),(0,-.026,L-.022),(.034,.030,.026)); lid=melt(.012,over,nail)
        if not low: return np.where(t>L-.04,melt(.012,melt(-.012,over,-cut),nail),melt(-.012,lid,-cut))
        dp=ip(t,[-.13,-.04,.07,.17,.29,.39,.45],[.040,.130,.185,.168,.105,.045,.014]); wl=w*ip(t,[-.13,0,.10,.25,.45],[.94,.97,1.10,1.08,.82])*(1+.10*np.exp(-((h+.09)/.05)**2)); un=(np.sqrt((x/wl)**2+(np.minimum(h+.012,0)/dp)**2+(np.maximum(h+.012,0)/.07)**2+1e-9)-1)*np.minimum(wl,dp)*.75; un=np.maximum(un,np.maximum(t-(L-.030),-.12-t)); return melt(-.004,un,cut+.0010)
    def arm(s,p):
        q=p.copy(); A=np.array(s.ARM); d=(q-A[1])@s.AN; q=q+np.outer(d,s.AN)*.75; t=melt(.03,rod(q,A,[.075,.108,.100,.050]))
        for dz,dy,r in ((-.070,-.030,.036),(-.012,-.062,.040),(.046,-.036,.034)): t=melt(.022,t,rod(q,[A[2]+[0,0,dz*.5],A[3]+[0,dy,dz]],[.055,r]))
        return t*.6
    def weigh(s,W,n,P,kind,side):
        y=P[:,1]; k='L' if side>0 else 'R'
        if kind=='body':
            hd=sst(.800,.905,y); nk=sst(.62,.76,y)*(1-hd); rest=1-hd-nk; th=sst(.24,.12,y)*sst(.0,.08,np.abs(P[:,0])); hip=sst(.52,.30,y)*(1-th); W[:,n['head']]=hd; W[:,n['neck']]=nk; tl=sst(-.30,-.40,P[:,2])*sst(.55,.45,y); W[:,n['tail1']]=rest*tl; W[:,n['chest']]=rest*(1-th-hip)*(1-tl); W[:,n['hips']]=rest*hip*(1-tl)
            for q,g in(('L',1),('R',-1)): W[:,n['leg'+q]]=rest*th*(P[:,0]*g>0)*(1-tl)
        if kind=='leg': f=sst(.12,.06,y); W[:,n['foot'+k]]=f; W[:,n['leg'+k]]=1-f
        if kind=='up': W[:,n['head']]=1
        if kind=='low': W[:,n['jaw']]=1
        if kind=='arm': wing(W,n,P,s.ARM,side,k)
    def paint(s,Q,N,cd,no,mix,big):
        x,y,z=np.abs(Q[...,0]),Q[...,1],Q[...,2]; fine=no(60,16,60)*.6+no(120,34,120)*.4; wide=no(6,6,6); one=np.ones(Q.shape[:2]+(3,)); body=cd==0
        c=one*H('#FBF7EF'); c=mix(c,H('#E6DED2'),np.clip(sst(.1,-.8,N[...,1])*.6+sst(-.1,-.8,N[...,2])*.35,0,1)); c=c*(1+.075*fine+.03*wide)[...,None]
        c=mix(c,H('#4A4650'),sst(-.36,-.44,z+.05*fine)*sst(.5,.44,y)*.92); c=mix(c,H('#F7DFA6'),.50*sst(.90,1.18,y)*sst(.12,-.18,z)); m=np.hypot((x-.128)/.100,(y-1.058)/.098); c=mix(c,H('#F7C86A'),sst(1.12,.84,m+.10*fine)*sst(.10,.18,z)*.85); c=mix(c,H('#F58F7C'),.70*np.exp(-(((x-.205)/.042)**2+((y-.955)/.036)**2))*sst(.08,.14,z))
        lg=mix(one*H('#8D96AD'),H('#6B7490'),.5*sst(.1,-.6,N[...,1])); lg=mix(lg,H('#B4BCD0'),.45*np.clip(N[...,1],0,1)*sst(.10,.05,y)); a=np.arctan2(x-.152,z-.02); toe=np.exp(-((np.abs(np.abs(a)-.235))/.05)**2)*sst(.05,.12,z)*sst(.0,.4,N[...,1]); lg=mix(lg,H('#6B7490'),toe*.55); c=np.where((cd==1)[...,None],lg,c)
        al=np.clip((s.ARM[0][1]+.08-y)/.50,0,1); ar=mix(one*H('#FBF7EF'),H('#4A4650'),sst(.36,.52,al+.10*fine+.05*np.sin(z*46))); ar=mix(ar,H('#6B6672'),sst(.55,.9,al)*np.clip(.35+fine*1.6,0,.7)); c=np.where((cd==2)[...,None],ar*(1+.07*fine)[...,None],c)
        t,h,_=s.bend(Q.reshape(-1,3)); t,h=t.reshape(x.shape),h.reshape(x.shape); up=mix(one*H('#F3B9A6'),H('#F7D9A8'),sst(.04,.32,t)); up=mix(up,H('#F09A78'),sst(.415,.445,t)*.8); up=mix(up,H('#FFE6CF'),.40*np.clip(N[...,1],0,1)); up=mix(up,H('#B96F63'),np.exp(-(((x-.024)/.007)**2+((t-.115)/.020)**2))*sst(.2,.6,N[...,1])*.8); lo=mix(one*H('#F7B27F'),H('#F08E72'),sst(-.03,-.17,h)*.60); lo=mix(lo,H('#E88A7C'),.25*np.exp(-((np.mod(x*36+t*3,1)-.5)/.16)**2)*sst(-.03,-.07,h)); flat=sst(.55,.90,N @ np.array([0,.87,.50])); ins=(cd==4)*flat*sst(1.0,.86,x/ip(t,[-.12,.0,.10,.27,.39,.445,.475],[.118,.120,.104,.072,.064,.046,.010]))+(cd==3)*sst(-.55,-.90,N @ np.array([0,.87,.50])); bi=np.where((cd==4)[...,None],lo,up); bi=mix(bi,H('#B5483F'),ins*.92); c=np.where((cd>=3)[...,None],bi*(1+.03*fine)[...,None],c); return c
    def extras(s): return dict(height=1.36,kind='wings',restArm=0,jaw=.34,sitDrop=.05,sitLeg=1.2,neckR=[.17,.17],head=dict(w=.27,front=.29,back=-.22,top=1.262),
      face=dict(z=.10,rim='#f2efe8',eye=dict(x=s.EYE['x'],y=s.EYE['y'],rx=.052,ry=.060,iris='#3A2412',irisLow='#8A5A2C',ir=.047,ia=1.15,ix=-.009,iy=-.002,pr=.60,glint=[.008,.023,.0145],lash='#2A1C16'),brow=dict(x=.134,y=1.160,w=.052,h=.020,t=.0135,rot=-.18,col='#BDB4A8'),mouth=None),
      sockets=dict(hat=['head',[0,1.25,.03]],face=['head',[0,1.06,.27]],neck=['neck',[0,.76,.04]],back=['chest',[0,.45,-.36]],chest=['chest',[0,.50,.28]],waist=['hips',[0,.30,0]],handL=['handL',None],handR=['handR',None]))
def wing(W,n,P,ARM,side,k):
    A=np.array(ARM)*[side,1,1]; t=sum(np.clip((P-a)@(b-a)/((b-a)@(b-a)),0,1) for a,b in zip(A[:-1],A[1:])); a=sst(.0,.35,t); f=sst(.75,1.25,t); h=sst(1.75,2.2,t); W[:,n['chest']]=1-a; W[:,n['arm'+k]]=a*(1-f); W[:,n['fore'+k]]=a*f*(1-h); W[:,n['hand'+k]]=a*f*h
# ================= the frilled lizard
class Lizard:
    id='lizard'; name='Lizard'; height=1.30; kind='lizard'
    HC=np.array([0,.985,.040]); EYE=dict(x=.160,y=1.018); ARM=[(.205,.600,.030),(.300,.500,.055),(.335,.395,.120),(.330,.330,.170)]; TAIL=chain([(0,.23,-.18),(0,.095,-.40),(.06,.085,-.62),(.20,.20,-.80),(.26,.38,-.82)],18); TR=np.interp(np.linspace(0,1,18),[0,.2,.5,.8,1],[.150,.105,.070,.045,.020])
    FC=np.array([0,.900,-.075])      # the frill's middle, behind the head
    BONES=dict(root=(None,(0,0,0)),hips=('root',(0,.28,-.03)),chest=('hips',(0,.46,.0)),neck=('chest',(0,.68,.03)),head=('neck',(0,.760,.030)),jaw=('head',(0,.88,.11)),frill=('head',(0,.900,-.075)),
      legL=('hips',(.150,.24,.0)),legR=('hips',None),footL=('legL',(.175,.075,.03)),footR=('legR',None),armL=('chest',ARM[0]),armR=('chest',None),foreL=('armL',ARM[1]),foreR=('armR',None),handL=('foreL',ARM[2]),handR=('foreR',None),tail1=('hips',(0,.17,-.27)),tail2=('tail1',(.06,.085,-.62)))
    def parts(s,q):
        yield 'body',0,s.body,(-.42,.0,-.92),(.42,1.30,.48),.0118 if q else .0195,.13 if q else .15
        for g in(1,-1): yield 'arm',g,s.arm,(.12,.22,-.10),(.46,.70,.30),.0095 if q else .0145,.16 if q else .13
        yield 'frill',0,s.frill,(-.52,.46,-.34),(.52,1.36,.08),.0105 if q else .0165,.17 if q else .16
    def body(s,p):
        q=mir(p); t=melt(.12,ell(q,(0,.360,-.010),(.265,.265,.235)),rod(p,[(0,.46,.005),(0,.62,.025),(0,.76,.03)],[.215,.170,.140])); L=rod(q,[(.150,.24,.0),(.172,.125,.010),(.175,.070,.020)],[.105,.076,.066])
        for a,l,r in((0,.150,.034),(30,.130,.031),(-30,.130,.031)): c,k=math.cos(a*D),math.sin(a*D); L=melt(.028,L,rod(q,[(.176+k*.03,.045,.03+c*.03),(.176+k*l*1.1,.036,.03+c*l*1.1)],[.045,r]))
        t=melt(.05,t,L); t=melt(.06,t,rod(p,s.TAIL,s.TR)); hd=melt(.11,ell(q,s.HC,(.285,.245,.262)),ell(q,s.HC+[.125,-.085,.050],(.165,.135,.180))); hd=melt(.10,hd,ell(q,s.HC+[0,-.085,.205],(.165,.090,.150))); hd=melt(.05,hd,ell(q,s.HC+[.150,.135,.075],(.095,.075,.105)))      # brow ridges
        return np.maximum(melt(.05,t,hd),-p[:,1]+.002)
    def arm(s,p):
        A=np.array(s.ARM); d=rod(p,A,[.070,.056,.048,.050]); e=nrm(A[3]-A[2]); sd=nrm(np.cross(e,[0,1,0]))
        for a in(-1,0,1): d=melt(.018,d,rod(p,[A[3]+sd*a*.022,A[3]+e*(.078-.012*abs(a))+sd*a*.050],[.026,.020]))
        return melt(.018,d,rod(p,[A[3]-[0,0,0],A[3]+np.array([-.045,.030,.028])],[.026,.019]))
    def fr(s,p):
        v=p-s.FC; a=np.arctan2(v[:,0],v[:,1]); r=np.hypot(v[:,0],v[:,1]); k=np.abs(a); R=ip(k,[0,.35,.9,1.7,2.5,3.14],[.330,.375,.445,.440,.385,.335]); return v,a,r,R*(1+.030*np.cos(a*18))
    def frill(s,p):
        v,a,r,R=s.fr(p); z=v[:,2]+.10*r+.50*r**2*0-.018*np.cos(a*18)*sst(.18,.42,r)      # a shallow, softly pleated fan that opens forward a little at its rim
        return np.maximum(np.maximum(np.abs(z)-.0165*ip(r,[0,.3,.45],[1.25,1.05,.85]),r-R),.10-r)*.8
    def weigh(s,W,n,P,kind,side):
        y=P[:,1]; k='L' if side>0 else 'R'
        if kind=='frill': W[:,n['frill']]=1
        if kind=='arm': wing(W,n,P,s.ARM,side,k)
        if kind=='body':
            hd=sst(.735,.825,y)*(P[:,2]>-.35); nk=sst(.60,.72,y)*(1-hd)*(P[:,2]>-.35); rest=1-hd-nk; tz=np.linalg.norm(P[:,None]-s.TAIL[None],axis=2); u=tz.argmin(1)/17.; on=sst(.10,.24,u)*(P[:,2]<-.20); t2=sst(.42,.62,u)*on; t1=on-t2; th=sst(.27,.16,y)*sst(.03,.10,np.abs(P[:,0]))*(1-on)*(P[:,2]>-.22); ft=sst(.115,.070,y)*th; hip=sst(.52,.30,y)*(1-th)*(1-on); W[:,n['head']]=hd; W[:,n['neck']]=nk; W[:,n['tail1']]=rest*t1; W[:,n['tail2']]=rest*t2; W[:,n['hips']]=rest*hip; W[:,n['chest']]=rest*np.clip(1-th-hip-on,0,1)
            for q,g in(('L',1),('R',-1)): m=(P[:,0]*g>0); W[:,n['foot'+q]]=rest*ft*m; W[:,n['leg'+q]]=rest*(th-ft)*m
    def paint(s,Q,N,cd,no,mix,big):
        x,y,z=np.abs(Q[...,0]),Q[...,1],Q[...,2]; X=Q[...,0]; fine=no(46,46,46)*.6+no(90,90,90)*.4; wide=no(6,6,6); one=np.ones(Q.shape[:2]+(3,)); cell=ni.gaussian_filter(np.random.default_rng(3).random(x.shape),big/520.); cell=(cell-cell.mean())/cell.std()
        base=one*H('#B7B36A'); c=mix(base,H('#8C9150'),np.clip(sst(.2,-.7,N[...,2])*.55+wide*.5,0,1)); belly=sst(.05,.55,N[...,2])*sst(.74,.62,y)*sst(.10,.16,y)*sst(1.15,.80,x/ip(y,[.1,.3,.5,.7],[.12,.185,.165,.125])+fine*.12); c=mix(c,H('#F6E7BC'),belly*.95)
        ban=np.exp(-((np.mod(y*8.2-.10*np.sign(z)+wide*.12,1)-.5)/.17)**2)*sst(.30,-.25,N[...,2])*sst(.70,.60,y)*sst(.16,.22,y); c=mix(c,H('#6F7A41'),ban*.55*(z>-.26)); tb=np.exp(-((np.mod(np.linalg.norm(Q-s.TAIL[0],axis=-1)*7.2,1)-.5)/.20)**2)*sst(-.27,-.33,z); c=mix(c,H('#6F7A41'),tb*.62)
        m=np.hypot(x/.215,(y-.862)/np.where(y>.862,.085,.13)); c=mix(c,H('#F6E7BC'),sst(1.18,.72,m+fine*.12)*sst(.12,.24,z)*.92); c=mix(c,H('#F6E7BC'),sst(.80,.74,y)*sst(.66,.72,y)*sst(.0,.12,z)*.9); c=mix(c,H('#E9A24F'),sst(1.12,.80,np.hypot((x-.16)/.112,(y-1.022)/.112)+fine*.08)*sst(.06,.14,z)*.42)
        c=mix(c,H('#5E6A38'),np.exp(-(((x-.034)/.0085)**2+((y-.938)/.007)**2))*sst(.28,.33,z)); c=mix(c,H('#7E8748'),sst(1.10,1.20,y)*.45); c=mix(c,H('#F08C6C'),.66*np.exp(-(((x-.232)/.046)**2+((y-.905)/.038)**2))*sst(.06,.13,z)); c=mix(c,H('#8C9150'),(cd==2)*sst(.44,.36,y)*.5); c=mix(c,H('#7E8748'),sst(.08,.03,y)*(cd==0)*sst(-.2,.05,z)*.55)
        v,a,r,R=(k.reshape(x.shape+(-1,)).squeeze(-1) if k.ndim==1 else k for k in s.fr(Q.reshape(-1,3))); u=r/R; f=mix(one*H('#F6A04C'),H('#EE6F4E'),sst(.62,.92,u)); f=mix(f,H('#F9CE72'),sst(.60,.40,u)); f=mix(f,H('#D9523F'),np.exp(-((np.mod(a*18/(2*np.pi)+.5,1)-.5)/.12)**2)*sst(.45,.75,u)*.45); sp=np.exp(-(((np.mod(a*9/(2*np.pi),1)-.5)*2*np.pi/9*r/.022)**2+((u-.74)/.055)**2)); f=mix(f,H('#FFF0CC'),sp*.9); f=mix(f,H('#C9543F'),sst(-.1,-.7,N[...,2])*.35); c=np.where((cd==3)[...,None],f*(1+.05*fine)[...,None],c*(1+.022*np.clip(cell,-1.6,1.6)*(1-belly*.6)+.05*fine+.03*wide)[...,None]); return c
    def extras(s): return dict(height=1.30,kind='lizard',restArm=0,sitDrop=.05,sitLeg=1.2,neckR=[.16,.16],head=dict(w=.30,front=.34,back=-.22,top=1.225),
      face=dict(z=.10,rim='#fff2d8',eye=dict(x=s.EYE['x'],y=s.EYE['y'],rx=.063,ry=.072,iris='#4A2A0C',irisLow='#C07A22',ir=.057,ia=1.12,ix=-.011,iy=-.002,pr=.58,glint=[.010,.028,.0175],lash='#2B2414'),brow=dict(x=.168,y=1.128,w=.044,h=.018,t=.0080,rot=-.24,col='#565F2E'),
        mouth=dict(y=.848,w=.170,curve=.056,cleft=0,t=.0055,line='#4A3A1C',inner='#7A2424',tongue='#E58A80',open=.066,ow=.026,oh=.034,oy=-.022,phil=0)),
      sockets=dict(hat=['head',[0,1.215,.04]],face=['head',[0,1.02,.33]],neck=['neck',[0,.70,.04]],back=['chest',[0,.45,-.24]],chest=['chest',[0,.50,.24]],waist=['hips',[0,.30,0]],handL=['handL',None],handR=['handR',None]))
CODE=dict(body=0,leg=1,arm=2,up=3,low=4,frill=3)
def thin(V,Q,ratio):
    m=bpy.data.meshes.new('d'); m.from_pydata(V.tolist(),[],Q.tolist()); o=bpy.data.objects.new('d',m); bpy.context.scene.collection.objects.link(o); d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio; d.use_collapse_triangulate=True; d.use_symmetry=True; d.symmetry_axis='X'; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co[:] for v in e.vertices]); e.calc_loop_triangles(); F=np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(o,do_unlink=True); return V,F
def surface(fn,lo,hi,h,ratio):
    ax=[np.arange(a-2*h,b+2.5*h,h) for a,b in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); g=fn(G.reshape(-1,3)).reshape(G.shape[:3]); V,Q=surfnets(g,h,[a[0] for a in ax])
    for _ in range(3): e=h*.2; d=np.stack([fn(V+np.eye(3)[i]*e)-fn(V-np.eye(3)[i]*e) for i in range(3)],1)/(2*e); V=V-d*(fn(V)/np.maximum((d**2).sum(1),1e-6))[:,None].clip(-h,h)*.9
    return thin(V,Q,ratio)
def unwrap(V,F,margin=.006):
    m=bpy.data.meshes.new('u'); m.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new('u',m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=62*D,island_margin=margin,area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); uv=np.array([l.uv[:] for l in m.uv_layers[0].data]); L=np.array([l.vertex_index for l in m.loops]); bpy.data.objects.remove(o,do_unlink=True); return uv.reshape(-1,3,2),L.reshape(-1,3)
def build(out,A,q):
    bpy.ops.wm.read_factory_settings(use_empty=True); B=dict(A.BONES)
    for k in B:
        if B[k][1] is None: a=B[k[:-1]+'L'][1]; B[k]=(B[k][0],(-a[0],a[1],a[2]))
    NAMES=list(B); num={k:i for i,k in enumerate(NAMES)}; AT=np.array([B[k][1] for k in NAMES],float); Vs=[];Fs=[];kd=[];n=0
    for k,g,fn,lo,hi,h,ratio in A.parts(q):
        v,f=surface(fn,lo,hi,h,ratio)
        if g<0: v=v*[-1,1,1]; f=f[:,::-1]
        Vs.append(v); Fs.append(f+n); kd+=[(k,g)]*len(v); n+=len(v)
    V=np.concatenate(Vs); F=np.concatenate(Fs); uv,Lp=unwrap(V,F); key=np.c_[Lp.ravel(),np.round(uv.reshape(-1,2)*65535).astype(int)]; u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); src=Lp.ravel()[ix]; T=inv.ravel().reshape(-1,3); P=V[src]; UV=uv.reshape(-1,2)[ix]; UV=np.c_[UV[:,0],1-UV[:,1]]
    vn=np.zeros_like(V); fn_=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(vn,F[:,i],fn_) for i in range(3)]; N=nrm(vn)[src]; kinds=np.array([k for k,g in kd])[src]; sg=np.array([g for k,g in kd])[src]; Wt=np.zeros((len(P),len(NAMES)))
    for k,g in dict.fromkeys(kd): m=(kinds==k)&(sg==g); w=np.zeros((m.sum(),len(NAMES))); A.weigh(w,num,P[m],k,g); Wt[m]=w
    wv=np.unique(np.round(P*2e4).astype(int),axis=0,return_inverse=True)[1].ravel(); k_=wv.max()+1; ew=np.unique(np.sort(wv[np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])],1),axis=0); dg=np.maximum(np.bincount(ew.ravel(),minlength=k_),1)[:,None]; w0=np.zeros((k_,len(NAMES))); np.add.at(w0,wv,Wt); w0/=np.bincount(wv,minlength=k_)[:,None]; w1=w0
    for _ in range(8 if q else 3): t_=np.zeros_like(w1); np.add.at(t_,ew[:,0],w1[ew[:,1]]); np.add.at(t_,ew[:,1],w1[ew[:,0]]); w1=.4*w1+.6*t_/dg
    m_=(kinds=='body'); Wt[m_]=w1[wv][m_]; Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9)
    al=BVHTree.FromPolygons(P.tolist(),T.tolist()); m=36; a=np.arange(m)*2.39996; z=1-(np.arange(m)+.5)/m; hm=np.stack([np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z],1); sky=np.zeros(len(P))
    for i in range(len(P)):
        c=N[i]; uu=nrm(np.cross(c,[.3,.9,.2] if abs(c[1])<.9 else [1,0,0])); vv=np.cross(c,uu); st=Vector(P[i]+c*.006); s=0.
        for k in range(m): r=al.ray_cast(st,Vector(uu*hm[k,0]+vv*hm[k,1]+c*hm[k,2]),.30)[3]; s+=hm[k,2]*((r/.30)**.5 if r is not None else 1.)
        sky[i]=s/hm[:,2].sum()
    s_=np.bincount(wv,sky,k_)/np.bincount(wv,minlength=k_); e2=np.r_[ew,ew[:,::-1]]
    for _ in range(5): s_=.4*s_+.6*np.bincount(e2[:,0],s_[e2[:,1]],k_)/dg[:,0]
    sky=s_[wv]; f=f'{out}/{A.id}{"" if q else "-lite"}'; S=1024 if q else 512; code=np.array([CODE[k] for k in kinds],float); o,got,_=lay(UV,T,np.c_[P,N,code,sky],np.zeros((S,S,3))); Q,Nn,cd,ao=o[...,:3],nrm(o[...,3:6]),np.round(o[...,6]),o[...,7]
    G=np.random.default_rng(5).random((48,48,48)); no=lambda fx,fy,fz:ni.map_coordinates(G,[(Q[...,i]*f_+3)%47 for i,f_ in enumerate((fx,fy,fz))],order=1)-.5; mix=lambda c,to,a:c*(1-np.clip(a,0,1)[...,None])+np.asarray(to)*np.clip(a,0,1)[...,None]
    c=A.paint(Q,Nn,cd,no,mix,S); sh=np.clip((ao-.25)/.65,0,1); shade=mix(np.ones((S,S,3))*[.66,.56,.60],np.ones(3),sh); c=c*shade*(1+.05*Nn[...,1][...,None]); Image.fromarray((np.clip(c,0,1)*255).round().astype('u1')).save(f+'.webp',quality=90 if q else 86,method=6)
    gloss=np.select([(kinds=='up')|(kinds=='low'),kinds=='leg'],[80,40],20 if A.id=='lizard' else 0); face=(kinds=='body')&(P[:,1]>.74)&(P[:,2]>.06); save(f,A,NAMES,num,B,AT,P,N,UV,Wt,T,np.c_[face*255,gloss,np.clip(sky*255,0,255),0*P[:,0]].astype('u1'))
def save(f,A,NAMES,num,BN,AT,P,N,U,Wt,T,mask):
    o=np.argsort(-Wt,axis=1)[:,:4]; w=np.take_along_axis(Wt,o,1); w=w/w.sum(1,keepdims=True); wi=np.round(w*255).astype(int); wi[:,0]+=255-wi.sum(1); o=np.where(wi>0,o,0)
    pq=np.zeros((len(P),4),'<i2'); pq[:,:3]=np.round(P/2.2*32767); nq=np.zeros((len(P),4),'i1'); nq[:,:3]=np.round(nrm(N)*127); ib=np.tile(np.eye(4,dtype='<f4').T.reshape(16),(len(NAMES),1)); ib[:,[0,5,10]]=2.2; ib[:,12:15]=-AT; B=b'';views=[];acc=[]
    def add(a,ct,ty,norm=False,stride=None,target=34962,**k): nonlocal B; b=a.tobytes(); v=dict(buffer=0,byteOffset=len(B),byteLength=len(b)); v.update({'target':target} if target else {}); v.update({'byteStride':stride} if stride else {}); views.append(v); acc.append(dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=ty,**({'normalized':True} if norm else {}),**k)); B+=b+b'\0'*(-len(b)%4)
    add(pq,5122,'VEC3',True,8,min=pq[:,:3].min(0).tolist(),max=pq[:,:3].max(0).tolist()); add(nq,5120,'VEC3',True,4); add(np.round(np.clip(U,0,1)*65535).astype('<u2'),5123,'VEC2',True); add(o.astype('u1'),5121,'VEC4'); add(wi.astype('u1'),5121,'VEC4',True); add(mask,5121,'VEC4',True); add(T.astype('<u2').ravel(),5123,'SCALAR',target=34963); add(ib.astype('<f4'),5126,'MAT4',target=None); nodes=[]
    for k in NAMES: p=BN[k][0]; d=dict(name=k,translation=[round(float(v),5) for v in AT[num[k]]-(AT[num[p]] if p else 0)]); ch=[num[c] for c in NAMES if BN[c][0]==k]; d.update({'children':ch} if ch else {}); nodes.append(d)
    nodes.append(dict(name=A.id,mesh=0,skin=0)); X=dict(id=A.id,name=A.name,**A.extras()); g=dict(asset=dict(version='2.0',generator='13pages characters3d'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0,len(NAMES)])],nodes=nodes,meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2,JOINTS_0=3,WEIGHTS_0=4,_MASK=5),indices=6,material=0)])],materials=[dict(pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.7))],textures=[dict(source=0)],images=[dict(uri=os.path.basename(f)+'.webp')],skins=[dict(joints=list(range(len(NAMES))),inverseBindMatrices=7)],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(B))],extras=X)
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); r=struct.pack('<III',0x46546C67,2,28+len(js)+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+B; open(f+'.glb','wb').write(r); z=gzip.compress(r,9,mtime=0); open(f+'.glb.gz','wb').write(z); print(os.path.basename(f),len(P),'points',len(T),'faces',len(r)//1024,len(z)//1024,'kB, high',P[:,1].max().round(3))
ALL=dict(pelican=Pelican,lizard=Lizard)
if __name__=='__main__':
    o=sys.argv[1]; os.makedirs(o,exist_ok=True); lite=[a for a in sys.argv[2:] if a in('full','lite')]
    for k in [a for a in sys.argv[2:] if a in ALL] or ALL:
        for q in lite or('full','lite'): build(o,ALL[k](),q=='full')
