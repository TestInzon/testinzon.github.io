"""pieces_twin.py : four of the first twenty once more in 3D, in the shape of their pictures (avatars/wear/, drawn by tools/blender/faces/wear.py):
Koda's beanie and gum leaf crown, Sunny's raincoat, Lumi's sun hat. The pictures stay as they are; these make only the files for the game."""
from pieces_body import *
PX=dict(koda=(5.321,-.020,-.607,1.345,.012))      # how a dot of the picture (1024 wide) comes to the game's measures: size, middle, eye line there and here, depth
def px(K,x,y): S_,cx,ez,ey,dz=PX[K.b.n]; return ((x-512)/100-cx)/S_,((512-y)/100-ez)/S_+ey
def ears(K,down=.22):
    """how far a point is from the ears, in every turn they make under a hat, and from the way down below them: the hat is cut open there"""
    b=K.b; T_=b.P[b.allF[(b.wear[b.allF]>.5).sum(1)>1]]; P=np.concatenate([(T_*np.array([i,j,6-i-j])[None,:,None]/6).sum(1) for i in range(7) for j in range(7-i)]); P=P[np.unique(np.round(P/.018).astype(int),axis=0,return_index=True)[1]]; L=[]
    for s,n in ((1,'earL'),(-1,'earR')):
        Q=P[P[:,0]*s>0]; o=np.array(b.rest[n]); 
        for x,z in ((0,0),(2.1,0),(-2.1,0),(0,4.1*s),(0,-3.8*s)): L.append((Q-o)@(R('z',z)@R('x',x))[:3,:3].T+o)
    L=np.concatenate(L); L=np.concatenate([L-[0,h,0] for h in np.arange(0,down+.01,.03)]); L=L[np.unique(np.round(L/.014).astype(int),axis=0,return_index=True)[1]]; t=cKDTree(L); return lambda V:t.query(V)[0]
def sheet(K,P,ink,wrap=True):
    """rows of points (rows, round, 3) as a cloth that can be cut; ink(row, column) -> name"""
    n,m=P.shape[:2]; F=grid(n,m,wrap); ik=np.array([[ink(i,j) for j in range(m if wrap else m-1)] for i in range(n-1)],object).ravel(); T=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]]; V=P.reshape(-1,3); T=T[(np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1)>1e-9)]; ik=np.r_[ik,ik]
    ok=np.r_[[True]*0]; T0=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]]; keep=np.linalg.norm(np.cross(V[T0[:,1]]-V[T0[:,0]],V[T0[:,2]]-V[T0[:,0]]),axis=1)>1e-9; return dict(V=V,F=T0[keep],N=vnormals(V,T0[keep]),ink=ik[keep])
def lay(K,M,soft,to=None,hem=None,r=.011,keep=None):
    """puts such a cloth on; to(points) = where its cut edge is closed to, hem = an ink for a roll along the cut"""
    V,F=M['V'],M['F']; k=np.round(V*2e5).astype(np.int64); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); F=inv[F]; V=V[ix]; ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); F=F[ok]; ik=M['ink'][ok]
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); q=np.sort(e,1); _,iv,c=np.unique(q[:,0]*len(V)+q[:,1],return_inverse=True,return_counts=True); E=e[c[iv.ravel()]==1]
    if keep is not None: E=E[keep(V[E].mean(1))]
    p=K.add(V,F,ik,soft); p['edge']=(V,E)
    if to is not None and len(E): I=to(V[E.ravel()]); n=len(E); a=V[E]; K.add(np.concatenate([a[:,0],a[:,1],I[1::2],I[0::2]]),np.c_[np.arange(n),np.arange(n)+n,np.arange(n)+2*n,np.arange(n)+3*n],hem or ik[0],80)
    if hem: trim(K,p,r,hem,None if keep is None else (lambda x:keep(x)),k=6,step=.026,soft=1.6)
    return p
@piece('koala-beanie','head')
def beanie(K):
    """knitted in ribs, a broad turned-up edge and one fluffy pompom; Koda's ears come out through openings at the sides"""
    f=H(K); K.ink('wool','#5ea6dc','knit',True); K.ink('wool2','#5298d0','knit',True); K.ink('dark','#27587f','knit',True); K.ink('pom','#fffaf0','knit'); K.ink('pom2','#f3e8d2','knit')
    N=K.n(44,20,60); each=[2,4,4][K.q]; m=N*each; a=np.arange(m)*360/m; ridge=np.abs(np.cos(np.arange(m)*np.pi/each))**.8 if K.q else (np.arange(m)%2==0)*1.; top=.505; yb=-.045
    R0=lambda y:f.r(a,np.full(m,y)); base=np.maximum(R0(.02),R0(-.02)); row=lambda y,r,rb:f.p(a,np.maximum(r+rb*ridge,0),np.full(m,y))
    skin_=lambda P:(lambda q,an:f.p(an,f.r(an,q[:,1])+.004,q[:,1]))((P-f.c)@f.R,np.degrees(np.arctan2(((P-f.c)@f.R)[:,0],((P-f.c)@f.R)[:,2])))
    # the crown, first a little wider than the head, then an egg
    h=np.linspace(0,1,K.n(17,7,40)); rise=.13+(top-.13)*np.sin(h*np.pi/2)**.92; wide=np.cos(h*np.pi/2)**.66; dome=np.stack([row(y,np.maximum((base+.016)*w,f.r(a,np.full(m,y))+.012 if y<.30 else 0),.017*min(1,w*2.2)) for y,w in zip(rise,wide)])
    ink=lambda i,j:'wool' if K.q or j%2==0 else 'wool2'
    # the turned-up edge: from inside, round below, up outside and back in
    P=[(yb+.012,.006,0),(yb-.004,.020,.2),(yb,.036,.6),(yb+.022,.050,1),(yb+.080,.056,1),(yb+.140,.052,1),(yb+.166,.044,.8),(yb+.176,.028,.4),(yb+.168,.012,0)]; cuff=np.stack([row(y,np.maximum(f.r(a,np.full(m,y)),base*.985)+o,.013*k) for y,o,k in P])
    d=ears(K); gap=.052; 
    for S_,nm in ((dome,ink),(cuff,ink)):
        M=sheet(K,S_,nm); M=cut(M,d(M['V'])-gap); lay(K,M,75,skin_,'dark',.0125,lambda x:d(x)<gap+.02)
    c=f.p(0,0,top+.075); K.ball(T(*c),.105,'pom2',16); n=[110,660,3000][K.q]; rn=np.random.default_rng(6); i=np.arange(n)+.5; e=np.arccos(1-2*i/n); t=i*2.39996; q=np.stack([np.sin(e)*np.cos(t),np.cos(e),np.sin(e)*np.sin(t)],1)
    for k in range(n):      # tufts of wool
        L=.046*rn.uniform(.75,1.2); w=[.032,.0155,.008][K.q]; z=q[k]; x=nrm(np.cross(z,[.2,.3,.9])); y=np.cross(z,x); b=c+z*.090; tip=c+z*(.105+L)+rn.normal(0,.010,3); V=np.r_[[b+x*w,b-x*w*.5+y*w*.86,b-x*w*.5-y*w*.86,tip]]; K.add(V,np.array([[0,1,3],[1,2,3],[2,0,3]]),'pom' if k%3 else 'pom2',85)
@piece('koala-crown','head')
def leafcrown(K):
    """long gum leaves and three pale blossoms on a twig, above Koda's brow"""
    f=H(K); K.ink('bloom','#fffaf0','petal',True); K.ink('bloom2','#f8ebcb','petal',True); K.ink('leaf','#6b9a45','leaf'); K.ink('leaf2','#547f35','leaf'); K.ink('twig','#8a6b34','wood'); hd=K.b.head
    def at_(x,y,o=.012):
        gx,gy=px(K,x,y); h=hd.ray_cast(Vector((gx,gy,2)),Vector((0,0,-1)))
        if h[0] is None: h=hd.find_nearest(Vector((gx,gy,.1)))
        p=np.array(h[0]); n=np.array(h[1]); n=n if n@(p-np.array([0,1.6,0]))>0 else -n; return p+n*o,n
    line=lambda a:mix(.085,-.055,sm(10,115,side(a))); A=np.linspace(-118,118,K.n(44,16)); K.tube(f.on(A,.010,line(A)),.0105,'twig',K.n(8,5))
    B=np.linspace(118,242,K.n(30,12)); K.tube(f.on(B,.008,-.055-.02*np.sin((B-118)/124*np.pi)),.0075,'twig',K.n(6,4))
    LV=[(425,312,218,218,.24),(420,308,371,186,.20),(560,302,474,122,.25),(618,306,612,179,.17),(640,322,800,233,.23),(372,330,198,442,.23),(440,318,290,408,.21),(602,318,742,425,.23),(680,344,819,454,.23),(520,312,626,330,.17),(470,310,300,335,.17),(590,314,652,250,.14)]
    for i,(x0,y0,x1,y1,w) in enumerate(LV):
        p,n=at_(x0,y0); s=np.array(px(K,x1,y1)); gp=np.array(px(K,x0,y0)); v=np.array([s[0]-gp[0],s[1]-gp[1],0.]); L=np.linalg.norm(v); v/=L
        # a leaf over the skin lies on it, one that goes past the head stands free, leaning a little forwards
        z=nrm(np.array([n[0]*.5,n[1]*.2+.25,1.])); y=nrm(v-(v@z)*z); m=np.eye(4); m[:3,:3]=np.c_[np.cross(y,z),y,z]; m[:3,3]=p+n*.010; m=m@R('x',10); q=ap(m,np.array([[0,L,0]]))[0]; h=hd.find_nearest(Vector(q)); g=np.array(q)-np.array(h[0]); g=(g * np.array(h[1])).sum()
        for _ in range(24):      # its end and its middle keep clear of the skin
            pts=ap(m,np.array([[u*w/5.3*.8,L*t,0] for t in (.35,.65,1.) for u in (-1,0,1)])); D_=[]
            for c in pts: h=hd.find_nearest(Vector(c)); D_.append((c-np.array(h[0]))@np.array(h[1]))
            if min(D_)>.016: break
            m=m@R('x',4)
        K.blade(m,L*1.05,w/5.3*.92,'leaf' if i%2==0 else 'leaf2',.012,.80,.22,.13,(9,5))
    def down(m):      # behind the ears a leaf leans on the round of the head, or its tip stands off alone when seen from the side
        for t in range(-44,10,2):
            D_=[]
            for c in ap(m@R('x',t),np.array([[u*.02*k_,.125*k_,0] for k_ in (.3,.55,.8,1.) for u in (-1,0,1)])): h=hd.find_nearest(Vector(c)); D_.append((c-np.array(h[0]))@np.array(h[1]))
            if min(D_)>.007: return t
        return 9
    for a,y0_ in ((-92,.02),(95,.02),(-74,.05),(77,.05),(150,-.05),(-150,-.05),(180,-.07)):      # smaller ones along the twig
        for s in (1,-1): m=f.M(a,float(line(np.array(a))) if abs(a)<118 else -.06,.016,up=6,roll=-s*72-(8 if s>0 else -8)); K.blade(m@R('x',9 if abs(a)<118 else down(m)),.125,.024,'leaf2' if s>0 else 'leaf',.012,.8,.2,.13,(6,4))
    for x,y,r in ((446,300,.074),(512,304,.062),(562,309,.056)):
        p,n=at_(x,y,.036); K.ball(T(*p),r*.62,'bloom2',12); k=[36,230,700][K.q]; i=np.arange(k)+.5; e=np.arccos(1-1.75*i/k); t=i*2.39996; u=nrm(np.cross(n,[.1,1,.2])); w=np.cross(n,u); rn=np.random.default_rng(x)
        for j in range(k): z=n*np.cos(e[j])+(u*np.cos(t[j])+w*np.sin(t[j]))*np.sin(e[j]); q=nrm(np.cross(z,[.3,.2,.9])); q2=np.cross(z,q); b=p+z*r*.5; b_=[.0115,.0050,.0026][K.q]; tip=p+z*r*rn.uniform(.95,1.18); K.add(np.array([b+q*b_,b-q*b_*.5+q2*b_*.86,b-q*b_*.5-q2*b_*.86,tip]),np.array([[0,1,3],[1,2,3],[2,0,3]]),'bloom' if j%4 else 'bloom2',85)
@piece('turtle-sunhat','head')
def sunhat(K):
    """a round woven crown with a coral band, the brim falling all round; over the ear it is short, for the hibiscus"""
    f=H(K); K.ink('band','#f0695a','cloth',True); K.ink('band2','#c94f43','cloth',True); K.ink('straw','#e2b566','straw'); K.ink('straw2','#d0a055','straw'); m=K.n(112,44,240); a=np.arange(m)*360/m; one=np.ones(m)
    base=np.maximum(f.r(a,0*a+.02),f.r(a,0*a+.06))+.014; short=1-.93*sm(46,22,np.abs(a-85)); W=mix(.270,.235,sm(30,160,side(a)))*short; tt=np.linspace(0,1,K.n(13,5)); wv=lambda i:(.0022 if i%2 else -.0022) if K.q else 0
    top=[f.p(a,base+W*t+.004,.040-W*(.10*t+.62*t**1.7)+.006*np.sin(np.radians(a*3))*t+wv(i)) for i,t in enumerate(tt)]; edge=[f.p(a,base+W+.010,.036-W*.72),f.p(a,base+W+.004,.026-W*.72)]; low_=[f.p(a,base+W*t-.002,.026-W*(.10*t+.62*t**1.7)+.006*np.sin(np.radians(a*3))*t) for t in tt[::-1]]
    basket=lambda i,j:'straw' if (i+j)%2 else 'straw2'
    brim=np.stack(top+edge+low_); M=sheet(K,brim[::-1],lambda i,j:basket(i,j) if abs(i-len(brim)/2+1)>1.6 else 'straw2'); lay(K,M,75)
    hs=np.linspace(0,1,K.n(20,8)); y=np.r_[.012,.046+(.400-.046)*np.sin(hs*np.pi/2)**.95]; w=np.r_[1.,np.cos(hs*np.pi/2)**.62]; dome=np.stack([f.p(a,np.maximum((base+.004)*q+(wv(i) if q>.1 else 0),(f.r(a,0*a+h)+.012)*(h<.24)*(q>.05)),0*a+h) for i,(h,q) in enumerate(zip(y,w))]); M=sheet(K,dome,basket); lay(K,M,75)
    rb=lambda h:np.interp(h,y,w); B=[(.048,.004,'band2'),(.052,.013,'band'),(.075,.014,'band'),(.100,.013,'band'),(.105,.004,'band2')]; M=sheet(K,np.stack([f.p(a,(base+.004)*rb(h)+o,0*a+h) for h,o,_ in B]),lambda i,j:'band2' if i in(0,3) else 'band'); lay(K,M,60)
@piece('cockatoo-raincoat','skin')
def raincoat(K):
    """a red raincoat with sleeves, a wide soft collar and two big buttons"""
    K.thick=.095; K.ink('rain','#d8322a','rubber',True); K.ink('rain2','#a8231d','rubber',True); K.ink('but','#f2e3bc','shell'); K.ink('but2','#d9c592','shell'); S0=skin(K); hem=.215; low_hem=lambda V:mix(hem,.258,sm(105,160,side(AX(V))))      # shorter behind, over the tail
    fl=lambda V,M:.022+.020*sm(.62,.24,V[:,1])*(1-np.clip(M['arm']*2,0,1))+.0035*np.sin(AX(V)*D*9)*sm(.55,.25,V[:,1])*(1-np.clip(M['arm']*2,0,1)); M=relax(cuts(S0,under(K,0,.2,.735),lambda V,M:V[:,1]-low_hem(V),wrist_(K,.70)),4); p=wear(K,M,fl,'rain','rain2'); trim(K,p,.011,'rain2',step=.028)
    y=np.linspace(.655,hem+.012,K.n(16,8)); K.tube(np.array([Ft(K,-.050,q,.030+.020*float(sm(.62,.24,q)))[:3,3] for q in y]),.0055,'rain2',5)
    for q in (.535,.385): button(K,Ft(K,0,q,.034+.020*float(sm(.62,.24,q))),.037,'but','but2')
    f=K.b.frame('neck',[0,.74,0],0); n=K.n(72,32); a=np.linspace(4,356,n); L=mix(.170,.115,sm(20,110,side(a)))*sm(0,20,np.minimum(a,360-a)+4); yt=0*a+mix(-.005,.020,sm(20,120,side(a))); rows=[]      # the collar: from the neck out and down over the shoulders
    for t in np.linspace(0,1,K.n(8,5)): rows.append((yt+.012*np.sin(t*np.pi)-L*t*.62,.020+L*t*.80+.012*np.sin(t*np.pi)))
    up=np.stack([f.p(a,np.maximum(f.r(a,h*0+yt)+o,f.r(a,h)+.040),h) for h,o in rows]); dn=np.stack([f.p(a,np.maximum(f.r(a,h*0+yt)+o-.012,f.r(a,h)+.030),h-.010) for h,o in rows[::-1]]); M=sheet(K,np.concatenate([up,dn])[::-1],lambda i,j:'rain' if i>=len(rows) else 'rain2',False); q=lay(K,M,60); q['J'],q['W']=None,None; del q['J'],q['W']; K.tube(up[-1],.0095,'rain2',K.n(7,4))
