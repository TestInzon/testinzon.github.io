"""pieces_wally.py : what Wally got once the owner's new sheet was there (Dec 27, 2026): narrow shoulders, short arms before the belly, tall ears that
stand up, a sprig of wattle by the left one. What sits by that ear takes the wattle's place."""
from pieces import *
from pieces_body import *
import pieces as _p
def H(K,y):
    """Wally became shorter on Dec 28, 2026 (tools/blender/wally): heights here are those of the taller one, this says where they are now"""
    from scipy.interpolate import PchipInterpolator
    return y-.20*(1 if K.b.kind=='face' else float(PchipInterpolator([-.2,.10,.36,.56,.86,1.14,2.4],[0,0,.36,.48,.76,1,1])(y)))
def by_ear(K,out=0.,roll=0.,yaw=48,lean=-32):
    """by the left ear, where the wattle is; in the picture turned a little more to whoever looks"""
    return (T(.250,H(K,1.706),.130)@R('y',22)@R('x',-14) if K.b.kind=='face' else T(.238,H(K,1.682),.040)@R('y',yaw)@R('x',lean))@T(0,0,out)@R('z',roll)
def round_(y): return lambda V,M:y+5.6*V[:,0]**2-V[:,1]      # a round neckline in the picture, up to behind the cheeks
def few(K,M): return lighten(M,1000) if K.q==0 else M      # for small views: fewer faces before the stripes are drawn, not after
@piece('wallaby-pot','head')
def pot(K):
    """a flowerpot upside down, just before the ears; a seedling has found the hole"""
    K.ink('clay','#efa583','stone',True); K.ink('clay2','#d98662','stone',True); K.ink('paint','#fff4e2','stone'); K.ink('soil','#5a3d2c','stone'); K.ink('stem','#8fc356','leaf'); K.ink('leaf','#6fb545','leaf'); K.ink('leaf2','#94d062','leaf')
    z=.120; y=crown(K,0,z) if K.b.kind!='face' else K.b.head.ray_cast(Vector((0,3,z)),Vector((0,-1,0)))[0].y; m=T(-.010,y-.036,z)@R('x',11)@R('z',5)@S(.965)
    K.lathe([(.126,.012),(.134,.000),(.147,-.002),(.152,.006),(.152,.056),(.146,.063),(.130,.065),(.127,.070),(.118,.106),(.1115,.132),(.098,.190),(.090,.199),(.040,.200),(.033,.196),(.031,.180)],m,['clay2']*2+['clay']*4+['clay2']+['clay','paint']+['clay']*3+['clay2']*2,40,32)
    K.lathe([(.120,.060),(.122,.020),(.126,.012)],m,'soil',30); K.ball(m@T(0,.186,0)@S(1,.45,1),.034,'soil',12)
    P=spline(np.array([[0,.185,0],[.004,.235,.004],[-.004,.285,.006]]),K.n(8,4)); K.tube(ap(m,P),np.linspace(.0095,.0065,len(P)),'stem',K.n(8,5)); q=m@T(-.004,.283,.006)
    for s,L,i in ((1,.105,'leaf'),(-1,.092,'leaf2')): K.blade(q@R('z',-s*58)@R('y',s*25),L,.034,i,.016,.35,.35,.16,(8,6))
    K.blade(q@R('z',8)@R('x',-10),.042,.013,'leaf2',.004,.6,.3,.3,(5,4))
def berry(K,m,r):
    """hangs down from m, seeds all over, a green star on top"""
    p=[(.001,-1.42),(.20,-1.36),(.46,-1.14),(.74,-.78),(.93,-.36),(.97,-.08),(.84,.16),(.52,.29),(.001,.32)]; K.lathe([(a*r,b*r) for a,b in (p if K.q else p[::2])],m,['red2']+['red']*(7 if K.q else 3),18 if K.q else 10,70)
    X,Y=np.array([a for a,b in p[1:7]]),np.array([b for a,b in p[1:7]])
    for j in range([0,14,40][K.q]):
        t=(j+.5)/[0,14,40][K.q]; y=mix(-1.10,-.02,t); a=j*2.39996; x=np.interp(y,Y,X); e=1e-2; sl=(np.interp(y+e,Y,X)-np.interp(y-e,Y,X))/(2*e); n=nrm(np.array([math.sin(a),-sl,math.cos(a)])); k=nrm(np.cross([0,1,0],n)); g=np.eye(4); g[:3,:3]=np.c_[k,np.cross(n,k),n]; g[:3,3]=np.array([math.sin(a)*x*r,y*r,math.cos(a)*x*r]); K.ball(m@g@S(.62,1,.45),r*.105,'seed',5)
    cap(K,m@T(0,r*.27,0),r)
def cap(K,m,r):
    if not K.q: return K.lathe([(r*.80,-.16*r),(r*.80,-.10*r),(.18*r,.10*r),(.10*r,.45*r),(.001,.46*r)],m,'leaf',12)
    n=6 if K.q else 5
    for i in range(n): K.blade(m@R('y',i*360/n+12)@R('x',104),r*.86,r*.24,'leaf' if i%2 else 'leaf2',r*.10,.6,.15,.16,[(2,2),(4,4),(6,5)][K.q])
    K.tube(ap(m,np.array([[0,-.02*r,0],[0,.45*r,0]])),r*.12,'leaf',5)
@piece('wallaby-strawberry','chest')
def strawberry(K):
    """strawberries on a green vine; of one only the little green star is left"""
    f=Nk(K); K.ink('red','#e8393f','shell',True); K.ink('red2','#c92a35','shell',True); K.ink('seed','#ffe49a','straw'); K.ink('leaf','#5fa845','leaf'); K.ink('leaf2','#7cc257','leaf'); K.ink('vine','#5b8f3c','leaf'); K.ink('petal','#fffaf4','petal'); K.ink('core','#f5c033','petal')
    y=vhang(-.080,.010,85) if K.b.kind!='face' else vhang(-.075,.175,62); o=lambda a:mix(.020,.014,sm(30,120,side(a))); face=K.b.kind=='face'
    if face: y=lambda a:-.075+.245*(np.abs(((np.asarray(a,float)+180)%360)-180)/50)**1.15; q=np.linspace(-41,41,60); K.tube(f.on(q,o(q)-.05*sm(35,41,np.abs(q)),y(q)),.0085,'vine',8)
    else: loop(K,f,y,o,.0085,None,'vine',80 if K.q else 44)
    for i,(a,r) in enumerate(((0,.046),(-24,.041),(24,None),(-47,.036),(47,.036)) if not face else ((0,.046),(-16,.041),(16,None),(-30,.036),(30,.036))):
        c=f.on(a,float(o(a))+.012+(r or .036)*.55,float(y(np.array(float(a))))-.018); d=(f.R @ np.array([math.sin(a*D),0,math.cos(a*D)])); m=np.eye(4); m[:3,:3]=np.c_[nrm(np.cross([0,1,0],d)),[0,1,0],d]; m[:3,3]=c; g=m@R('x',9)@R('z',[4,-7,6,9,-8][i])
        if r: berry(K,g@T(0,-.012,0),r)
        else: cap(K,g@T(0,-.002,0),.044)
    for a in ((12,-12,-36,36,150,-150,180)[:7 if K.q else 4] if not face else (8,-8,-23,23)): K.blade(f.M(a,float(y(np.array(float(a))))+.004,float(o(a))+.008,up=12,roll=(a*7)%60-30),.052,.018,'leaf2' if a%8 else 'leaf',.006,.4,.25,.14,(5,4) if K.q else (3,2))
    for a in (128,-128,165,-165) if not face else ():
        m=f.M(a,float(y(np.array(float(a)))),float(o(a))+.014,up=6,roll=a); [K.ball(m@T(0,0,-.004)@S(1,1,.25),.026,'petal',10)] if not K.q else [K.blade(m@R('z',72*i)@T(0,.006,0),.028,.0125,'petal',.004,.0,.2,.16,(4,4)) for i in range(5)]; K.ball(m@T(0,0,.004)@S(1,1,.6),.0105,'core',7)
@piece('wallaby-bee','skin')
def bee(K):
    """a knitted jumper with a bee's stripes, short sleeves for short arms, two small wings on the back"""
    K.ink('wool','#f9c433','knit',True); K.ink('wool2','#dfa51d','knit',True); K.ink('dark','#4a3528','knit'); K.ink('wing','#e4f4fa','glass'); K.ink('vein','#a9d3e2','glass'); S0=skin(K); face=K.b.kind=='face'
    M=relax(cuts(S0,under(K,0,.2,H(K,1.000),.2) if not face else round_(H(K,1.035)),at(H(K,.375)),wrist_(K,.58)),3); M=few(K,M); M=plain(M,'wool')
    H_=[H(K,y) for y in ((.47,.62,.77,.92) if not face else (.845,.915,.985))]; w=.036 if not face else .021; b=lambda V,M,h,s:s*(V[:,1]-h)+w; M=split(M,*[at(h+s*w) for h in H_ for s in (1,-1)]); M=split(M,armhole(.42)); c=M['V'][M['F']].mean(1); ar=M['arm'][M['F']].mean(1); M['ink'][(np.min([np.abs(c[:,1]-h) for h in H_],axis=0)<w)&(ar<.42)]='dark'
    K.thick=.030; M['kept']=True; p=wear(K,M,.018 if K.q else .027,None,'wool2'); trim(K,p,.0125,'dark',step=.026,flat=.85)
    if not face:
        for s in (1,-1):
            m=Ft(K,s*.040,H(K,.880),.022,back=True)
            with on(K,m):
                for d,L,q in ((50,.300,.078),(98,.205,.058)): g=m@T(-s*.0,0,.006)@R('z',s*d)@R('x',16); K.blade(g,L,q,'wing',.012,-.15,.10,.08,(11,7)); K.tube(ap(g,np.array([[0,.012,.008],[q*.15*s,L*.5,.012],[0,L*.86,.014]])),.0040,'vein',4)
        m=Ft(K,0,H(K,.880),.026,back=True); K.ball(m@S(1,1.3,.6),.022,'dark',10)
def three(k):
    """the 3 as one line"""
    a=np.linspace(150,-82,k)*D; up=np.c_[np.cos(a)*.034,np.sin(a)*.031+.031]; b=np.linspace(82,-150,k)*D; lo=np.c_[np.cos(b)*.037,np.sin(b)*.034-.029]; return np.r_[up,[[-.004,.001]],lo]
@piece('wallaby-runner','skin')
def runner(K):
    """a runner's loose vest with a paper number pinned on, before and behind"""
    K.ink('mesh','#38a9b8','cloth',True); K.ink('mesh2','#23808f','cloth',True); K.ink('side','#ffd45c','cloth'); K.ink('paper','#fffaf0','paper'); K.ink('num','#33415c','paper'); K.ink('pin','#d5dbe2','silver'); face=K.b.kind=='face'; S0=skin(K)
    M=relax(cuts(S0,under(K,.060,.11) if not face else round_(H(K,1.035)),at(H(K,.410)),armhole(.55)),3); M=few(K,M); M=plain(M,'mesh'); g=lambda V,M:np.abs(V[:,2]+.02+.10*(H(K,.9)-V[:,1]))-.060 if not face else np.full(len(V),1.)
    if not face: M=split(M,g,at(H(K,.452))); c=M['V'][M['F']].mean(1); M['ink'][(np.abs(c[:,2]+.02+.10*(H(K,.9)-c[:,1]))<.060)&(c[:,1]<H(K,.90))&(M['arm'][M['F']].mean(1)<.35)]='side'; M['ink'][c[:,1]<H(K,.452)]='mesh2'
    M['kept']=True; p=wear(K,M,.018 if K.q else .027,None,'mesh2'); trim(K,p,.0105,'side',step=.026,flat=.8); yc,w,h=(H(K,.700),.128,.098) if not face else (H(K,.962),.100,.066); k=1.12 if not face else .78
    for s in (1,-1) if not face else (1,):
        bk=s<0; y0=yc+(.10 if bk else 0); r=.018
        def on_(P,out): return np.array([Ft(K,x*s,y0+y,out,back=bk,e=.03)[:3,3] for x,y in P])
        n=[6,12,24][K.q]; j=[5,9,18][K.q]; u,v=np.meshgrid(np.linspace(-w,w,n),np.linspace(-h,h,j),indexing='ij'); O=[on_(np.c_[u.ravel(),v.ravel()],o).reshape(n,j,3) for o in (.028,.0235)]; I=grid(n,j); V=np.r_[O[0].reshape(-1,3),O[1].reshape(-1,3)]; o=n*j
        ed=np.r_[np.arange(n)*j,(n-1)*j+np.arange(1,j),(np.arange(n)*j+j-1)[::-1][1:],np.arange(1,j-1)[::-1]]; e2=np.roll(ed,-1); K.add(V,np.r_[I[:,::-1],I+o,np.c_[ed,ed+o,e2+o,e2]],'paper',50); m0=Ft(K,0,y0,.03,back=bk)
        one=np.array([(-.036,.034),(-.004,.060),(-.004,-.060)])*k+[-.050*k/1.12,0]
        for P in (np.concatenate([np.linspace(one[0],one[1],K.n(4,3)),np.linspace(one[1],one[2],K.n(9,5))[1:]]),three(K.n(11,7))*k*.92+[.042*k/1.12,0]): K.tube(on_(P,.0295),.0130*k,'num',K.n(8,5),flat=.35,up=m0[:3,2])
        for x in (-1,1):
            for y in (-1,1): K.ball(Ft(K,x*(w-.016),y0+y*(h-.016),.031,back=bk)@S(1,1,.6),.0085,'pin',7)
@piece('wallaby-olive','head')
def olive(K):
    """a fresh sprig of olive, the leaf the dove came home with"""
    K.ink('leaf','#7f9d62','leaf'); K.ink('leaf2','#a9c08c','leaf'); K.ink('twig','#86704a','wood'); K.ink('olive','#6c8f2f','shell',True); K.ink('olive2','#4f6f24','shell',True); m=T(-.012,.004,.032)@by_ear(K,.004,17,48,-23)@S(1.25) if K.b.kind!='face' else T(.012,.020,.030)@by_ear(K,.012,14)@S(1.22)
    C=spline(np.array([[-.100,-.085,-.004],[-.050,-.030,.012],[.010,.030,.018],[.050,.110,.012]]),K.n(16,8)); K.tube(ap(m,C),np.linspace(.0085,.0050,len(C)),'twig',K.n(7,5))
    L=[(.10,-150,.105),(.12,-20,.100),(.30,128,.118),(.34,-22,.120),(.55,112,.120),(.60,-30,.118),(.80,92,.105),(.84,-34,.100),(.99,28,.105)]
    for i,(t,d,l) in enumerate(L): c=np.array([np.interp(t*(len(C)-1),np.arange(len(C)),C[:,j]) for j in range(3)]); K.blade(m@T(*c)@R('z',d-90)@R('x',12 if i%2 else 7)@R('y',18 if i%2 else -14),l,.0235,'leaf' if i%3 else 'leaf2',.010,.75,.30,.16,(8,5))
    for x,y,r,q in ((-.012,-.030,.027,20),(.036,.008,.029,-14),(-.052,.012,.024,40)):
        g=m@T(x,y,.036)@R('z',q); K.lathe([(.001,-1.32*r),(.45*r,-1.20*r),(.86*r,-.66*r),(1.*r,0),(.88*r,.62*r),(.48*r,1.12*r),(.001,1.24*r)],g,['olive2']+['olive']*5,14,80); K.tube(ap(g,np.array([[0,1.2*r,0],[.002,1.7*r,-.012]])),.0040,'twig',5)
@piece('wallaby-pinwheel','head')
def pinwheel(K):
    """a paper windmill on its stick, tucked in by the ear"""
    K.ink('p1','#9067dc','paper',True); K.ink('p2','#7750c0','paper',True); K.ink('q1','#fff0c2','paper'); K.ink('q2','#f0d589','paper'); K.ink('stick','#e0bd88','wood'); K.ink('pin','#ffd04a','gold'); face=K.b.kind=='face'; m=T(.020,-.010,.020)@by_ear(K,.066,8,30,-20) if face else T(-.004,-.006,.014)@by_ear(K,.007,8,50,-34); r=.150
    e=ap(m,np.array([[0,-.200,-.03]]))[0]; h,no=K.b.head.find_nearest(Vector(e))[:2]; h=np.array(h)+.004*np.array(no); a=ap(m,np.array([[0,.006,-.014]]))[0]
    K.tube(np.array([a,(a+h)/2,h]),.0085,'stick',K.n(8,5)); K.ball(T(*h),.0110,'stick',8)
    n,k=K.n(8,4),K.n(9,5); u=np.linspace(.0,1,n); v=np.linspace(0,1,k)
    for i in range(4):      # each corner of the paper bows forward and comes back to the middle
        g=m@R('z',90*i); a,c=('p1','p2') if i%2==0 else ('q1','q2'); U,V_=np.meshgrid(u,v,indexing='ij'); th=V_*66*D; ra=r*(1-.36*V_**2.2)*U; z=.004+.030*np.sin(np.pi*np.minimum(V_*1.1,1))*U; X=np.stack([np.cos(th)*ra,np.sin(th)*ra,z],-1).reshape(-1,3)
        V2=np.r_[X,X-[0,0,.005]]; o=n*k; I=grid(n,k); ed=np.r_[np.arange(n)*k,(n-1)*k+np.arange(1,k),(np.arange(n)*k+k-1)[::-1][1:],np.arange(1,k-1)[::-1]]; e2=np.roll(ed,-1); half=np.repeat(v[None,:-1]>.62,n-1,0).ravel(); K.add(ap(g,V2),np.r_[I[:,::-1],I+o,np.c_[ed,ed+o,e2+o,e2]],np.r_[np.where(half,c,a),np.full(len(I),c),np.full(len(ed),c)].astype(object),50)
    K.ball(m@T(0,0,.014)@S(1,1,.9),.0180,'pin',12)
