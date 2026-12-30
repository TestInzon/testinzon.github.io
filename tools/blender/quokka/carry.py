"""carry.py OUT [names] : what somebody carries for a job of the noticeboard (jobs-core.js, `carry`), each a small file of its own in characters3d/merchants/carry-<name>(-lite).w3d.gz, drawn by jobs3d.js.
The middle lies between the hands, looking along +z, up +y; built with the merchants' own inks and shapes (kit.py), so it is lit and painted like everything somebody wears."""
from kit import *
W_={}
def thing(n):
    def f(fn): W_[n]=fn; return fn
    return f
TAU_=2*np.pi
@thing('letter')
def letter(K): # a thick cream envelope with a red wax seal
    K.ink('env','#fff6e2','paper'); K.ink('line','#d3ab70','paper'); K.ink('wax','#d8443c','petal'); K.ink('back','#f3e2bd','paper')
    K.box(T(0,0,0),.260,.180,.022,'env',.008); K.slab(np.array([[-.122,.084],[.122,.084],[.012,-.016],[-.012,-.016]]),T(0,0,.0125),.008,'back',.003)
    K.tube(ap(T(0,0,.0205),np.array([[-.120,.080,0],[0,-.020,0],[.120,.080,0]])),.0042,'line',5); K.lathe([(.034,0),(.036,.007),(.028,.013),(.022,.010),(.001,.010)],T(0,-.014,.018)@R('x',90),'wax',K.n(20,12)); K.ball(T(0,-.014,.029)@S(1,1,.5),.012,'wax',8)
@thing('bread')
def bread(K): # a round basket with a cloth, two loaves and a roll
    K.ink('bas','#c98f4f','straw'); K.ink('bas2','#a8703a','straw'); K.ink('clo','#fff4de','cloth'); K.ink('clo2','#d8574a','cloth'); K.ink('crust','#d08a3f','petal'); K.ink('crust2','#e0a457','petal'); K.ink('cut','#f8e4b8','petal')
    K.lathe([(.001,-.090),(.115,-.090),(.128,-.075),(.158,.020),(.150,.026),(.120,-.066),(.001,-.070)],np.eye(4),'bas',K.n(30,18))
    for i,y in enumerate((-.070,-.040,-.010)): r=.131+.030*(y+.075)/.095; a=np.linspace(0,TAU_,K.n(49,25)); K.tube(np.c_[np.cos(a)*(r+.003+.003*np.sin(a*12+i*math.pi)),0*a+y,np.sin(a)*(r+.003+.003*np.sin(a*12+i*math.pi))],.0095,'bas2' if i%2 else 'bas',K.n(6,5))
    a=np.linspace(0,TAU_,K.n(49,25)); K.tube(np.c_[np.cos(a)*.157,0*a+.024,np.sin(a)*.157],.016,'bas2',K.n(8,5))
    n=K.n(40,20); a=np.linspace(0,TAU_,n+1); r=np.array([.060,.130,.172,.190]); V=np.concatenate([np.c_[np.cos(a)*q*(1+.05*np.sin(a*4)*(i>1)),np.array([.030,.042,.040,-.004][i])+.014*np.sin(a*4+.6)*(i>1),np.sin(a)*q*(1+.05*np.sin(a*4)*(i>1))] for i,q in enumerate(r)]); F=grid(4,n+1); K.add(np.r_[V,V-[0,.007,0]],np.r_[F[:,::-1],F+len(V)],'clo',60)
    K.tube(V[3*(n+1):]+[0,.001,0],.0065,'clo2',5)
    for x,z,q,k_,c in ((-.045,-.030,30,1.,'crust'),(.050,-.012,-24,.95,'crust2'),(.0,.070,80,.72,'crust2')):
        m=T(x,.070,z)@R('y',q)@S(k_,k_,k_); K.ball(m@S(.70,.62,1.30),.092,c,K.n(18,10)); [K.tube(ap(m,np.array([[-.040,.040,d-.012],[0,.0585,d],[.040,.040,d+.012]])),.0075,'cut',5,flat=.5) for d in (-.050,0,.050)]
@thing('pearl')
def pearl(K): # three pearls in an open shell
    K.ink('sh','#f3b9a6','shell'); K.ink('in','#fff1ea','pearl'); K.ink('p','#fffaf4','pearl'); n=K.n(36,20); m=K.n(9,5)
    a=np.linspace(-78,78,n+1)*D; rr=np.linspace(.02,1,m+1); P=np.array([[[math.sin(x)*r*(.150+.007*math.cos(x*22)*(r>.5)),-.050+.055*r*r+.005*r*math.cos(x*22),-.095+math.cos(x*.62)*r*.190] for x in a] for r in rr]).reshape(-1,3); F=grid(m+1,n+1); K.add(np.r_[P,P-[0,.013,0]],np.r_[F[:,::-1],F+len(P)],'in',50); K.parts[-1]['F']=K.parts[-1]['F']
    K.tube(P[m*(n+1):]+[0,-.004,0],.010,'sh',6); [K.ball(T(*p),r,'p',K.n(20,12)) for p,r in (((-.046,-.006,-.010),.036),((.040,-.004,-.020),.040),((.002,-.002,.048),.034))]
@thing('straw')
def straw(K): # a bundle, tied in the middle
    K.ink('st','#f0cb6a','straw'); K.ink('st2','#dcae48','straw'); K.ink('tie','#d8574a','cloth'); rng=np.random.default_rng(3); n=K.n(70,30)
    for i in range(n):
        q=math.sqrt((i+.5)/n); t=i*2.39996; y,z=math.cos(t)*q*.062,math.sin(t)*q*.062; f=1.+.75*q; e=.02*rng.normal(); K.tube(np.array([[-.23+e,y*f*1.35,z*f*1.35],[-.09,y,z],[.09,y,z],[.23+e,y*f*1.35,z*f*1.35]]),.0078 if K.q else .0115,'st' if i%3 else 'st2',5 if K.q else 4)
    a=np.linspace(0,TAU_,K.n(25,15)); K.tube(np.c_[0*a,np.cos(a)*.074,np.sin(a)*.074],.014,'tie',6,flat=.6)
@thing('bucket')
def bucket(K): # hangs from its handle: the hand is at the origin
    K.ink('wo','#b98350','wood'); K.ink('wo2','#8f6038','wood'); K.ink('ir','#565260','plastic'); K.ink('wa','#7cc4e8','glass'); n=K.n(12,9)
    K.lathe([(.001,-.340),(.088,-.340),(.092,-.336),(.118,-.135),(.108,-.132),(.084,-.320),(.001,-.320)],np.eye(4),'wo',K.n(24,14)); K.lathe([(.001,-.160),(.103,-.160)],np.eye(4),'wa',K.n(24,14))
    for i in range(n): x=(i+.5)/n*TAU_; K.tube(np.array([[math.cos(x)*.0915,-.334,math.sin(x)*.0915],[math.cos(x)*.1175,-.140,math.sin(x)*.1175]]),.0042,'wo2',4)
    for y,r in ((-.300,.0985),(-.175,.1145)): a=np.linspace(0,TAU_,K.n(33,19)); K.tube(np.c_[np.cos(a)*r,0*a+y,np.sin(a)*r],.0075,'ir',5)
    a=np.linspace(0,math.pi,K.n(17,9)); K.tube(np.c_[np.cos(a)*.112,-.150+np.sin(a)*.150,0*a],.0065,'ir',6); K.tube(np.array([[-.045,-.002,0],[.045,-.002,0]]),.013,'wo2',8)
@thing('sack')
def sack(K): # a small sack of flour, tied at the neck
    K.ink('sa','#f2e4c6','cloth'); K.ink('tie','#b5793f','straw'); K.ink('ear','#e0a93a','straw'); n=K.n(28,16)
    K.lathe([(.001,-.130),(.090,-.128),(.126,-.080),(.130,-.010),(.104,.060),(.040,.098),(.034,.112),(.062,.150),(.050,.158),(.001,.120)],S(1,1,.86),'sa',n); a=np.linspace(0,TAU_,K.n(21,13)); K.tube(np.c_[np.cos(a)*.042,0*a+.104,np.sin(a)*.036],.010,'tie',6)
    for s_ in (1,-1): K.tube(np.array([[0,-.07,.110],[s_*.010,-.02,.112],[s_*.030,.035,.100]]),.0055,'ear',5); [K.ball(T(s_*(.012+.007*i),-.035+.026*i,.112-.003*i)@R('z',-s_*30)@S(.6,1.1,.6),.014,'ear',7) for i in range(3)]
@thing('kite')
def kite(K): # a diamond of two colours with a tail
    K.ink('a','#e65a4c','cloth'); K.ink('b','#ffd057','cloth'); K.ink('st','#8a5e3a','wood'); K.ink('t','#3d86c6','cloth'); P=dict(t=(0,.250),r=(.165,.070),b=(0,-.240),l=(-.165,.070))
    for x,y,c in (('t','r','a'),('r','b','b'),('b','l','a'),('l','t','b')): K.slab(np.array([(0,.070),P[x],P[y]][::-1]),T(0,0,0),.006,c,.0)
    K.tube(np.array([[0,.255,-.008],[0,-.245,-.008]]),.006,'st',5); K.tube(np.array([[-.168,.070,-.010],[0,.070,-.016],[.168,.070,-.010]]),.006,'st',5)
    q=spline(np.array([[0,-.24,0],[.05,-.32,.02],[-.02,-.40,.03],[.04,-.48,.02]]),K.n(16,9)); K.tube(q,.004,'st',4)
    for i in (K.n(16,9)//4,K.n(16,9)//2,K.n(16,9)*3//4): [K.slab(np.array([[0,0],[s_*.045,.024],[s_*.045,-.024]])[::1 if s_>0 else -1],T(*q[i])@R('z',20*i),.006,'t',0) for s_ in (1,-1)]
if __name__=='__main__':
    from out import write
    for q,end in ((1,''),(0,'-lite')):
        for n,f in W_.items():
            if len(sys.argv)>2 and n not in sys.argv[2:]: continue
            b=Body('koda'); b.whole=BVHTree.FromPolygons([(0,9,0),(0,9,.1),(.1,9,0)],[(0,1,2)]); K=Kit(b,q); K.bone='root'; f(K); [p.pop('part',0) for p in K.parts]; write(K,f'{sys.argv[1]}/carry-{n}{end}'); print(n+end,sum(len(p['F']) for p in K.parts))
