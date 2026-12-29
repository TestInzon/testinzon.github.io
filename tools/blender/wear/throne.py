"""throne.py OUTDIR : the throne of the twelfth blessing (Rv 3:21), one file for all ten: world-throneseat(-lite).w3d.gz.
Drawn once, open, as a chair in its own measure: a place to stand on (y = 0), half as wide as 1, looking along +z. It is made of parts that can
move against each other (header: parts, [name, first point, how many, first face, how many]), and throne3d.js folds it: the seat goes up like a
theatre's, the arms go up beside the back, their legs slide in. fit: how each character carries it folded, small, on the back (three rows of a
matrix); open: how large it stands for that character, and how far in front of its middle the seat is."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.realpath(__file__)))
from pieces_glory import *
HINGE=dict(seat=(.225,.205),arm=(.55,.165)); TOP_=1.62; SEAT=.292; FOOT=.12; ARM=.62      # (y, z) of the two hinges; how high the back goes, the seat, the back's lower edge, how far the arms reach forwards from their hinge
def throne(K):
    shine(K); K.ink('pad','#ffcf55','petal'); K.name='throneseat'; tag=None
    def part(n):
        for p in K.parts: p.setdefault('part',n)
    r=.455; y1=TOP_-.42; D_=.13; a=np.linspace(0,np.pi,K.n(36,16))
    def A(q,lo,up=0.): c=np.c_[np.cos(a)*r*q,y1+np.sin(a)*.42*q+up]; u=np.linspace(0,1,K.n(8,4),endpoint=False); return np.r_[np.c_[0*u+r*q,mix(lo,c[0,1],u)],c,np.c_[0*u-r*q,mix(lo,c[0,1],u)][::-1]]
    I=T(0,0,0); K.slab(A(1,FOOT),I,D_,'g',.030); [K.tube(ap(I,np.c_[A(1.,FOOT+.03),0*A(1.,.10)[:,0]+s*D_*.46]),.030,'g2',K.n(9,6)) for s in (1,-1)]
    def cushion(f,lo):      # drawn in at each button, like real upholstery
        hi=y1+.42*.80; nr,nc=K.n(44,16,90),K.n(30,11,60); v=np.linspace(0,1,nr); Y=mix(lo,hi,v); W_=np.where(Y<=y1,r*.80,r*.80*np.sqrt(np.clip(1-((Y-y1)/(hi-y1))**2,1e-5,1))); u=np.sin(np.linspace(-1,1,nc)*np.pi/2); X=u[None]*W_[:,None]; Y2=np.repeat(Y[:,None],nc,1)
        e=np.minimum(W_[:,None]-np.abs(X),np.minimum(Y2-lo,(hi-Y2)*1.2)); z=.050*np.clip(1-np.clip(1-e/.080,0,1)**2,0,1)**.6+.002; b=[]
        for n,yy in enumerate(np.arange(lo+.17,TOP_-.22,.21)):
            for x_ in ((-1,0,1) if n%2 else (-.5,.5)): z-=.032*np.exp(-((X-x_*r*.46)**2+(Y2-yy)**2)/.050**2); b.append((x_*r*.46,yy))
        K.add(ap(f,np.stack([X,Y2,z],-1).reshape(-1,3)),grid(nr,nc,False),'pad',80); [K.ball(f@T(x,yy,.034)@S(1,1,.6),.024,'g2',10) for x,yy in b]
    for s in (1,-1):
        f=T(0,0,s*D_*.5)@R('y',0 if s>0 else 180); lo=FOOT+.08 if s<0 else SEAT-.05; cushion(f,lo); K.tube(ap(f,np.c_[A(.82,lo),0*A(.82,lo)[:,0]+.018]),.013,'g2',K.n(7,5),closed=True)
        if s<0: star(f@T(0,TOP_-.19,.046),K,.105,.046,.028,'g',8)
    for x in (1,-1):
        c=T(x*.5,0,0); H_=1.20; K.lathe([(.001,FOOT-.01),(.058,FOOT-.01),(.064,FOOT+.02),(.062,FOOT+.05),(.050,FOOT+.075),(.056,FOOT+.10),(.046,FOOT+.13),(.046,H_*.5),(.048,H_-.10),(.066,H_-.085),(.055,H_-.06),(.080,H_-.02),(.083,H_+.015),(.001,H_+.02)],c,['g2']*6+['g']*3+['g2']*4,24)
        K.ball(c@T(0,H_+.080,0),.068,'g',18); ringof(K,c@T(0,H_+.080,0)@R('x',90),.069,.010,'g2',26,6); K.ball(c@T(0,H_+.162,0),.027,'lt',12); [K.blade(c@R('y',a_)@T(0,H_+.014,.044)@R('x',30),.070,.024,'lt',.0,.4,.2,.25,(6,5)) for a_ in range(0,360,72)]
    f=T(0,TOP_-.02,0)      # the crest: a fan of leaves round a great pearl
    for a_,l_ in ((0,.215),(26,.19),(-26,.19),(52,.155),(-52,.155),(76,.125),(-76,.125)): K.blade(f@R('z',a_)@T(0,.02,0),l_,.050,'g' if a_ else 'lt',.0,.4,.0,.55,(8,6)); K.ball(f@R('z',a_)@T(0,.02+l_,0),.016,'lt',8)
    [K.ball(f@T(0,.010,s*D_*.42),.056,'lt',18) for s in (1,-1)]
    for n,t in enumerate(np.linspace(22,158,8)):
        if abs(t-90)>22: K.blade(T(math.cos(t*D)*r*1.02,y1+math.sin(t*D)*.42*1.02,0)@R('z',t-90),.110 if n%2 else .080,.032,'g',.0,.4,.0,.5,(7,5))
    part('back')
    for x in (1,-1): K.lathe([(.001,.0),(.082,.0),(.088,.022),(.080,.050),(.056,.062),(.050,FOOT+.04),(.001,FOOT+.04)],T(x*.5,0,0),['g2']*6,22)
    part('hind')
    # the seat, hinged behind: a tray with a cushion
    y0,z0=HINGE['seat']; L=.50; m=T(0,y0,z0+L/2-.02); K.box(m,.84,.085,L,'g',.018); K.box(m@T(0,.055,-.012),.76,.075,L-.06,'pad',.030 if K.q else .018); K.tube(ap(m,np.array([[-.42,-.012,L/2],[.42,-.012,L/2]])),.040,'g2',K.n(14,8)); [K.ball(m@T(u*.425,-.012,L/2),.046,'lt',14) for u in (1,-1)]; K.box(m@T(0,-.045,-.02),.66,.018,L-.14,'lt',.008); star(m@T(0,-.052,-.02)@R('x',90),K,.10,.044,.022,'g',8)
    part('seat')
    for x in (1,-1):      # an arm: a broad rail with a cushion on it, a scroll in front
        y,z=HINGE['arm']; e=T(x*.5,y,z); K.box(e@T(0,0,ARM/2-.05),.112,.080,ARM+.10,'g',.020); K.box(e@T(0,.054,ARM/2-.03),.100,.058,ARM-.10,'pad',.024 if K.q else .014); g=e@T(0,.004,ARM)
        K.tube(ap(g,np.array([[-.062,0,0],[.062,0,0]])),.074,'g2',K.n(24,12)); [K.lathe([(.001,.022),(.034,.021),(.048,.008),(.074,.003),(.074,-.006)],g@T(u*.062,0,0)@R('z',-90*u),'lt',20) for u in (1,-1)]; [K.blade(g@T(0,.050,.020)@R('y',a_)@R('x',38),.062,.022,'g',.0,.4,.2,.25,(6,5)) for a_ in (-40,0,40)]
    part('arm')
    for x in (1,-1):      # what slides out under it: a front leg and a closed side
        y,z=HINGE['arm']; K.lathe([(.001,.0),(.072,.0),(.080,.022),(.070,.050),(.046,.062),(.056,.084),(.046,.106),(.040,y*.55),(.048,y-.09),(.062,y-.07),(.048,y-.045),(.001,y-.03)],T(x*.5,0,z+ARM-.01),['g2']*5+['g']*3+['g2']*3,20); h=y-SEAT+.12; K.box(T(x*.5,y-h/2,z+ARM/2-.08),.052,h,ARM-.02,'g2',.012); [K.box(T(x*.5+u*.022,y-h/2-.012,z+ARM/2-.09),.022,h*.58,ARM*.60,'lt',.008) for u in (1,-1)]
    part('leg')
# who has it lower, narrower or closer, so that ears and feathers never go into it (measured with tests/clip.mjs, 29 Dec 2026): leans back, moves back, width, height
FITTED=dict(koda=(0,-.03,.84,.66),paddy=(.02,0,.94,1),roo=(.02,0,.88,.92),wally=(.02,0,.88,.92),sunny=(0,0,1,.84),finn=(0,.02,1,.96),kiki=(0,0,1,.96),lumi=(0,-.045,1,1),maggie=(0,.03,1,.76))
def carried(b):
    """folded on the back: as wide as the head, from over the tail to just above the head; open: large enough to sit in"""
    P=b.P; n=b.n; ear=n in('koda','roo','wally'); top=crown(Kit(b,1),0,TOP[n][0]) ; hd=b.P[np.unique(b.headF)]; w=np.quantile(np.abs(hd[:,0]),.98)
    lo=dict(sunny=.30,finn=.46,maggie=.62,kiki=.52,roo=.52,wally=.50,paddy=.44,lumi=.38).get(n,.34); hi=top+.05; sy=(hi-lo)/(TOP_-FOOT); sx=max(w*1.0/.555,.74*sy); sz=(sx+sy)/2*.95
    W=np.abs(P[:,0])<sx*.40; q=W&(P[:,1]>lo+.02)&(P[:,1]<lo+.80*sy)&(P[:,2]<0); hq=(np.abs(P[:,0])<sx*.5)&(P[:,1]>lo+.80*sy)&(P[:,1]<hi)
    front=(HINGE['seat'][1]+.088)*sz; up=.125*sz      # how far the folded seat and the back's cushion stand out
    hp=hd[(np.abs(hd[:,0])<sx*.34)&(hd[:,1]<hi)]; hz=hp[:,2].min(); hy=hp[hp[:,2]<hz+.02,1].mean(); by=lo+.40*sy; bz=np.quantile(P[q,2],.02); t=float(np.clip(math.atan2((hz-up)-(bz-front),hy-by),-.16,dict(maggie=.34,kiki=.24,roo=.20,wally=.20,paddy=.18).get(n,.10))) if hy>lo+.80*sy else 0.      # it leans with the back, so it rests above and below
    M=T(0,by,0)@R('x',t/D)@T(0,lo-FOOT*sy-by,0)@S(sx,sy,sz); i_=np.linalg.inv(M); p_=ap(i_,P[(P[:,1]>lo)&(P[:,2]<.1)]); lim=np.where((p_[:,1]>.20)&(p_[:,1]<.74)&(np.abs(p_[:,0])<.42),front/sz,np.where((p_[:,1]>FOOT)&(p_[:,1]<TOP_)&(np.abs(p_[:,0])<.44),.120,np.where((np.abs(np.abs(p_[:,0])-.5)<.07)&(p_[:,1]>.5)&(p_[:,1]<1.25),.21,-9))); z=np.quantile((p_[:,2]-lim)[lim>-9],.004)*sz+.012; m=T(0,0,z)@M
    if n in FITTED: t,z,kx,ky=FITTED[n]; p=ap(m,np.array([[0,.35,0]]))[0]; m=T(0,0,-z)@T(*p)@R('x',-t/D)@T(*-p)@m@T(0,.15*(1-ky),0)@S(kx,ky,1)
    big=max(1.30*sx,(top+.26)/TOP_*1.0); return m,big,top
@world('throneseat','body','chest')      # 12  3:21, folded on the back, for the profile pictures; the game folds it itself (folded() in characters3d-wear.js). There it stands higher: seen from the front its back would be hidden by the head
def throneseat(K):
    throne(K); m=carried(K.b if K.b.kind=='full' else FULL.setdefault(K.b.n,None) or FULL.update({K.b.n:Body(K.b.n)}) or FULL[K.b.n])[0]; m=T(0,crown(K,0,TOP[K.b.n][0])+dict(lumi=.20,paddy=.17,kiki=.19).get(K.b.n,.30)-ap(m,np.array([[0,TOP_,0]]))[0][1],0)@m if K.b.kind=='face' else m; up=lambda h:T(0,*HINGE[h])@R('x',-90)@T(0,-HINGE[h][0],-HINGE[h][1]); low=lambda y:T(0,y,0)@S(1,.04,1)@T(0,-y,0)
    F=dict(back=np.eye(4),hind=low(.15),seat=up('seat'),arm=up('arm'),leg=up('arm')@low(HINGE['arm'][0]-.01))
    for p in K.parts: p['V']=ap(m@F[p.pop('part')],p['V'])
if __name__=='__main__':
    from out import write; KK={k:{i:Body(NAMES[i],k) for i in NAMES} for k in ('full','lite')}; fit={}; op={}
    for i in NAMES: m,big,t=carried(KK['full'][i]); fit[i]=[round(float(x),4) for x in m[:3].ravel()]; op[i]=[round(float(big),3)]; print(NAMES[i],'lean %.1f'%math.degrees(math.atan2(m[2,1]/np.linalg.norm(m[:3,1]),1)),'worn %.2f x %.2f x %.2f'%tuple(np.diag(m)[:3]),'at',m[:3,3].round(2),'open %.2f'%big,'head %.2f'%t)
    for q,kind,end in ((1,'full',''),(0,'lite','-lite')): K=Kit(KK[kind]['koala'],q); K.bone='chest'; throne(K); write(K,f'{sys.argv[1]}/world-throneseat{end}',dict(fit=fit,open=op))
    print('@@ throneseat body shared')
